/**
 * Real checkout on Bachs, as a marketplace "destination charge":
 * the buyer pays Flik, Flik keeps its fee, and Bachs moves the seller's share
 * to their connected account when the payment settles.
 *
 * Flow: startCheckout (action) -> Bachs hosted checkout -> checkout.completed
 * webhook (http.ts) -> handleBachsEvent marks the order paid and adds the
 * products to the buyer's library. syncMyOrder re-checks with Bachs if the
 * webhook is late or not configured.
 */
import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { authComponent } from "./auth";
import type { BachsCheckoutSession } from "./lib/bachs";
import {
  BachsApiError,
  bachsRequest,
  DEFAULT_CURRENCY,
  formatMinorUnits,
  isCheckoutSessionPaid,
  parseMoney,
  toMinorUnits,
} from "./lib/bachs";
import type { Currency, Tally } from "./lib/fees";
import {
  amountInWords,
  CURRENCIES,
  canBePaid,
  FEE_WINDOW_MS,
  feeLevelFor,
  feeOnSale,
  isCurrency,
  rulesFor,
  tallyMinor,
  tallyOf,
  topLevelFrom,
} from "./lib/fees";
import type { ActionCtx, MutationCtx, QueryCtx } from "./lib/functions";
import {
  action,
  internalMutation,
  internalQuery,
  query,
} from "./lib/functions";
import { ownPrice } from "./lib/prices";
import { demoOff } from "./lib/realm";

const MAX_ITEMS_PER_ORDER = 20;

const currencyValidator = v.union(
  ...CURRENCIES.map((currency) => v.literal(currency))
);

/**
 * How an order can be paid. A naira order takes naira payment methods only, and
 * a mobile money one that country's phone wallets only, so nobody abroad gets
 * a local price on a foreign card. A card order takes a card in its own
 * currency only: paid in another, Bachs would report an amount that doesn't
 * match the order. Bachs takes one of these fields, never both.
 */
function paymentMethodsFor(currency: Currency) {
  const { kind } = rulesFor(currency);
  if (kind === "naira") {
    return {
      payment_method_types: ["NGN_CARD", "NGN_BANK_TRANSFER", "NGN_OPAY"],
    };
  }
  return kind === "mobile"
    ? { payment_method_types: [`MOMO_${currency}`] }
    : { payment_method_options: { USD_CARD: { currencies: [currency] } } };
}

function fail(
  code: string,
  message: string,
  extra: Record<string, string> = {}
): never {
  throw new ConvexError({ code, message, ...extra });
}

/** A product's price in the currency the buyer pays in. */
function priceToPay(product: Doc<"products">, currency: Currency) {
  const price = ownPrice(product, currency);
  if (price === undefined) {
    fail(
      "NO_LOCAL_PRICE",
      `${product.name} has no price in ${rulesFor(currency).name}. Pay in US dollars, or take it out of your bag.`
    );
  }
  return price;
}

/** Refuses an order the store can't take, or Bachs can't charge in one go. */
function checkPayable(
  store: Doc<"stores">,
  amountMinor: number,
  currency: Currency
) {
  if (!store.bachsAccountId) {
    fail(
      "SELLER_NOT_CONNECTED",
      "This store hasn't set up payouts yet, so it can't take payments."
    );
  }
  const amount = amountMinor / 100;
  if (canBePaid(amount, currency)) {
    return;
  }
  const { max, min } = rulesFor(currency);
  fail(
    "AMOUNT_OUT_OF_RANGE",
    amount > max
      ? `One payment can’t be more than ${amountInWords(max, currency)}. Take something out of your bag and buy it separately.`
      : `One payment can’t be less than ${amountInWords(min, currency)}.`
  );
}

/** A checkout that never got a Bachs session is abandoned after this long. */
const STALE_UNSTARTED_ORDER_MS = 2 * 60 * 1000;

const TRAILING_SLASHES = /\/+$/u;

function getSiteUrl() {
  const url = process.env.SITE_URL;
  if (!url) {
    throw new Error("SITE_URL is not set on this Convex deployment");
  }
  return url.replace(TRAILING_SLASHES, "");
}

async function grantOrder(ctx: MutationCtx, order: Doc<"orders">) {
  const now = Date.now();
  // Items are unique per order, so each can be granted independently.
  const grantItem = async (item: Doc<"orders">["items"][number]) => {
    const owned = await ctx.db
      .query("purchases")
      .withIndex("by_buyer_id_product_id", (q) =>
        q.eq("buyerId", order.buyerId).eq("productId", item.productId)
      )
      .first();
    if (!owned) {
      await ctx.db.insert("purchases", {
        buyerId: order.buyerId,
        productId: item.productId,
        orderId: order._id,
        createdAt: now,
      });
    }
    const product = await ctx.db.get(item.productId);
    if (product) {
      await ctx.db.patch(product._id, { sales: (product.sales ?? 0) + 1 });
    }
  };
  await Promise.all(order.items.map(grantItem));
}

/**
 * What a store sold in the 30 days before `now`, for its fee level: in kobo for
 * naira, or in US cents for every other currency together. It stops counting at
 * the top level, so a busy store stays cheap to check.
 */
async function soldLately(
  ctx: MutationCtx | QueryCtx,
  sellerId: string,
  tally: Tally,
  now: number
) {
  const enough = topLevelFrom(tally);
  let soldMinor = 0;
  for (const currency of CURRENCIES) {
    if (tallyOf(currency) !== tally) {
      continue;
    }
    const paid = ctx.db
      .query("orders")
      .withIndex("by_seller_id_status_currency_paid_at", (q) =>
        q
          .eq("sellerId", sellerId)
          .eq("status", "paid")
          .eq("currency", currency)
          .gte("paidAt", now - FEE_WINDOW_MS)
      )
      .order("desc");
    // biome-ignore lint/performance/noAwaitInLoops: it stops as soon as there's enough
    for await (const order of paid) {
      soldMinor += tallyMinor(order.amountMinor, currency);
      if (soldMinor >= enough) {
        return soldMinor;
      }
    }
  }
  return soldMinor;
}

type PaidResult = "paid" | "already_paid" | "mismatch" | "not_found";
type OrderStatus = Doc<"orders">["status"];

interface PendingOrder {
  amountMinor: number;
  buyerEmail: string;
  buyerName: string;
  currency: Currency;
  destination: string | null;
  holdsNaira: boolean;
  isFree: boolean;
  orderId: Id<"orders">;
  platformFeeMinor: number;
  storeId: Id<"stores">;
  storeName: string;
}

interface PayoutStore {
  bachsAccountId: string | null;
  email: string;
  name: string;
  storeId: Id<"stores">;
  storeName: string;
}

/**
 * Marks an order paid once Bachs confirms it. The amount and currency must
 * match what Flik asked for, so a tampered or mixed-up event can't unlock
 * products.
 */
async function markOrderPaid(
  ctx: MutationCtx,
  args: {
    orderId: Id<"orders"> | null;
    checkoutId: string;
    chargeId?: string;
    amountMinor: number | null;
    currency: string;
  }
): Promise<PaidResult> {
  const order =
    (args.orderId ? await ctx.db.get(args.orderId) : null) ??
    (await ctx.db
      .query("orders")
      .withIndex("by_bachs_checkout_id", (q) =>
        q.eq("bachsCheckoutId", args.checkoutId)
      )
      .first());

  if (!order) {
    return "not_found";
  }
  if (order.status === "paid") {
    return "already_paid";
  }
  if (
    (order.bachsCheckoutId && order.bachsCheckoutId !== args.checkoutId) ||
    order.amountMinor !== args.amountMinor ||
    order.currency !== args.currency.toUpperCase()
  ) {
    console.error("Bachs payment does not match order", {
      orderId: order._id,
      checkoutId: args.checkoutId,
    });
    return "mismatch";
  }

  const now = Date.now();
  await ctx.db.patch(order._id, {
    status: "paid",
    bachsCheckoutId: args.checkoutId,
    bachsChargeId: args.chargeId,
    paidAt: now,
    updatedAt: now,
  });
  await grantOrder(ctx, { ...order, status: "paid" });
  return "paid";
}

async function markPayoutsReady(ctx: MutationCtx, bachsAccountId: string) {
  const store = await ctx.db
    .query("stores")
    .withIndex("by_bachs_account_id", (q) =>
      q.eq("bachsAccountId", bachsAccountId)
    )
    .first();
  if (!store) {
    return "not_found";
  }
  if (!store.bachsPayoutsReady) {
    await ctx.db.patch(store._id, {
      bachsPayoutsReady: true,
      updatedAt: Date.now(),
    });
  }
  return "payouts_ready";
}

// ---------------------------------------------------------------------------
// Checkout
// ---------------------------------------------------------------------------

export const createPendingOrder = internalMutation({
  // Plain strings: carts kept in the browser can hold ids that no longer
  // exist, and those should get a clear message, not a validator error.
  args: {
    productIds: v.array(v.string()),
    currency: v.optional(currencyValidator),
  },
  handler: async (ctx, args): Promise<PendingOrder> => {
    const buyer = await authComponent.safeGetAuthUser(ctx);
    if (!buyer) {
      fail("UNAUTHORIZED", "Log in to buy.");
    }

    const productIds = [...new Set(args.productIds)];
    if (productIds.length === 0) {
      fail("EMPTY_CART", "Your cart is empty.");
    }
    if (productIds.length > MAX_ITEMS_PER_ORDER) {
      fail("CART_TOO_LARGE", "Buy up to 20 products at a time.");
    }

    const products = await Promise.all(
      productIds.map((id) => {
        const productId = ctx.db.normalizeId("products", id);
        return productId ? ctx.db.get(productId) : null;
      })
    );
    const available = products.filter(
      (product): product is Doc<"products"> => product?.status === "active"
    );
    if (available.length !== productIds.length) {
      fail(
        "UNAVAILABLE",
        "Something in your cart is no longer for sale. Remove it and try again."
      );
    }

    const sellerIds = new Set(available.map((product) => product.userId));
    if (sellerIds.size > 1) {
      fail(
        "MULTIPLE_STORES",
        "Check out one store at a time. Your cart has products from more than one store."
      );
    }
    const [sellerId] = [...sellerIds];
    if (sellerId === buyer._id) {
      fail("OWN_PRODUCT", "You can't buy your own products.");
    }

    const ownership = await Promise.all(
      available.map((product) =>
        ctx.db
          .query("purchases")
          .withIndex("by_buyer_id_product_id", (q) =>
            q.eq("buyerId", buyer._id).eq("productId", product._id)
          )
          .first()
      )
    );
    const ownedIndex = ownership.findIndex((purchase) => purchase !== null);
    if (ownedIndex !== -1) {
      fail(
        "ALREADY_OWNED",
        `You already own ${available[ownedIndex].name}. It's in your library.`
      );
    }

    const store = await ctx.db
      .query("stores")
      .withIndex("by_owner_id", (q) => q.eq("ownerId", sellerId))
      .first();
    if (store?.status !== "active") {
      fail("STORE_UNAVAILABLE", "This store isn't open right now.");
    }

    // Prices come from the database, never from the browser, which only picks
    // the currency.
    const wanted = args.currency ?? DEFAULT_CURRENCY;
    const items = available.map((product) => ({
      productId: product._id,
      name: product.name,
      price: priceToPay(product, wanted),
    }));
    const amountMinor = items.reduce(
      (sum, item) => sum + toMinorUnits(item.price),
      0
    );
    const isFree = amountMinor === 0;
    // Nothing is paid on a free order, so it's kept in dollars.
    const currency = isFree ? DEFAULT_CURRENCY : wanted;
    // Demo checkout is pretend: the order is paid on the spot and no money
    // moves, so it never needs the seller's Bachs account.
    const paidNow = isFree || ctx.realm === "demo";

    if (!paidNow) {
      checkPayable(store, amountMinor, currency);
    }

    // startCheckout settles the buyer's earlier checkouts first, so a pending
    // order that overlaps this cart here was started in another tab just now.
    const inCart = new Set(productIds);
    const pending = await ctx.db
      .query("orders")
      .withIndex("by_buyer_id", (q) => q.eq("buyerId", buyer._id))
      .filter((q) => q.eq(q.field("status"), "pending"))
      .collect();
    if (
      pending.some((pendingOrder) =>
        pendingOrder.items.some((item) => inCart.has(item.productId))
      )
    ) {
      fail(
        "CHECKOUT_IN_PROGRESS",
        "Checkout is already opening for this in another tab. Finish it there, or try again in a minute."
      );
    }

    const now = Date.now();
    const { percent } = feeLevelFor(
      await soldLately(ctx, sellerId, tallyOf(currency), now),
      currency
    );
    const orderId = await ctx.db.insert("orders", {
      buyerId: buyer._id,
      sellerId,
      storeId: store._id,
      items,
      currency,
      amountMinor,
      platformFeeMinor: isFree ? 0 : feeOnSale(amountMinor, percent, currency),
      feeRate: percent / 100,
      status: paidNow ? "paid" : "pending",
      createdAt: now,
      updatedAt: now,
      paidAt: paidNow ? now : undefined,
    });

    const order = await ctx.db.get(orderId);
    if (!order) {
      throw new Error("Order was not saved");
    }
    if (paidNow) {
      await grantOrder(ctx, order);
    }

    return {
      orderId,
      isFree: paidNow,
      amountMinor,
      platformFeeMinor: order.platformFeeMinor,
      currency,
      destination: store.bachsAccountId ?? null,
      holdsNaira: store.bachsHoldsNaira === true,
      storeId: store._id,
      buyerEmail: buyer.email,
      buyerName: buyer.name,
      storeName: store.name,
    };
  },
});

export const attachCheckout = internalMutation({
  args: {
    orderId: v.id("orders"),
    checkoutId: v.string(),
    checkoutUrl: v.string(),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.orderId, {
      bachsCheckoutId: args.checkoutId,
      bachsCheckoutUrl: args.checkoutUrl,
      updatedAt: Date.now(),
    });
  },
});

/** The buyer's unpaid orders that share a product with this cart. */
export const findOpenOrdersForCart = internalQuery({
  args: { productIds: v.array(v.string()) },
  handler: async (
    ctx,
    args
  ): Promise<
    Array<{
      orderId: Id<"orders">;
      checkoutId: string | null;
      checkoutUrl: string | null;
      createdAt: number;
      currency: string;
      sameItems: boolean;
    }>
  > => {
    const buyer = await authComponent.safeGetAuthUser(ctx);
    if (!buyer) {
      return [];
    }
    const wanted = new Set(args.productIds);
    const pending = await ctx.db
      .query("orders")
      .withIndex("by_buyer_id", (q) => q.eq("buyerId", buyer._id))
      .filter((q) => q.eq(q.field("status"), "pending"))
      .collect();
    return pending
      .filter((order) => order.items.some((item) => wanted.has(item.productId)))
      .map((order) => ({
        orderId: order._id,
        checkoutId: order.bachsCheckoutId ?? null,
        checkoutUrl: order.bachsCheckoutUrl ?? null,
        createdAt: order.createdAt,
        currency: order.currency,
        sameItems:
          order.items.length === wanted.size &&
          order.items.every((item) => wanted.has(item.productId)),
      }));
  },
});

/** Releases an unpaid order. A late payment for it is still accepted. */
export const markOrderCancelled = internalMutation({
  args: { orderId: v.id("orders") },
  handler: async (ctx, args) => {
    const order = await ctx.db.get(args.orderId);
    if (order?.status === "pending") {
      await ctx.db.patch(args.orderId, {
        status: "cancelled",
        updatedAt: Date.now(),
      });
    }
  },
});

export const markOrderFailed = internalMutation({
  args: { orderId: v.id("orders") },
  handler: async (ctx, args) => {
    const order = await ctx.db.get(args.orderId);
    if (order?.status === "pending") {
      await ctx.db.patch(args.orderId, {
        status: "failed",
        updatedAt: Date.now(),
      });
    }
  },
});

/** Points someone at the checkout they already have, which can still be paid. */
function refuseSecondCheckout(
  open: { currency: string; sameItems: boolean },
  checkoutUrl: string | null
): never {
  const { name } = rulesFor(
    isCurrency(open.currency) ? open.currency : DEFAULT_CURRENCY
  );
  fail(
    "CHECKOUT_OPEN",
    open.sameItems
      ? `You already have a checkout open for this in ${name}. Finish that one, or try again when it closes, within the hour.`
      : "You already have a checkout open with some of these products. Finish or leave that one first.",
    checkoutUrl ? { checkoutUrl } : {}
  );
}

/**
 * One open checkout per product: a second tab or a retry gets the same Bachs
 * page back instead of a second one it could also pay. Earlier checkouts that
 * were paid are recorded; expired or abandoned ones are cancelled. A checkout
 * in another currency is a different one: it isn't given back, and it can
 * still be paid, so it has to close first.
 */
async function settleOpenCheckouts(
  ctx: ActionCtx,
  productIds: string[],
  currency: Currency
): Promise<{ orderId: Id<"orders">; checkoutUrl: string } | null> {
  const openOrders: Array<{
    orderId: Id<"orders">;
    checkoutId: string | null;
    checkoutUrl: string | null;
    createdAt: number;
    currency: string;
    sameItems: boolean;
  }> = await ctx.runQuery(internal.payments.findOpenOrdersForCart, {
    productIds,
  });
  for (const open of openOrders) {
    if (!open.checkoutId) {
      if (Date.now() - open.createdAt < STALE_UNSTARTED_ORDER_MS) {
        fail(
          "CHECKOUT_IN_PROGRESS",
          "Checkout is already opening for this in another tab. Finish it there, or try again in a minute."
        );
      }
      // biome-ignore lint/performance/noAwaitInLoops: a buyer has few open orders, settled one by one
      await ctx.runMutation(internal.payments.markOrderCancelled, {
        orderId: open.orderId,
      });
      continue;
    }
    const session = await bachsRequest<BachsCheckoutSession>(
      ctx,
      `/v1/checkout-sessions/${encodeURIComponent(open.checkoutId)}`
    );
    if (isCheckoutSessionPaid(session)) {
      // Paid but the webhook hasn't landed: record it, so the new order
      // then stops the buyer paying again ("You already own…").
      await ctx.runMutation(internal.payments.applyCheckoutSession, {
        orderId: open.orderId,
        checkoutId: session.checkout_id,
        chargeId: session.charge?.payment_id ?? session.charge?.id,
        amount: session.amount,
        currency: session.currency,
      });
      continue;
    }
    if (session.status === "open") {
      // Still payable, so never released: Bachs has no way to close it.
      const checkoutUrl = session.checkout_url ?? open.checkoutUrl;
      const isSame = open.sameItems && open.currency === currency;
      if (isSame && checkoutUrl) {
        return { orderId: open.orderId, checkoutUrl };
      }
      refuseSecondCheckout(open, checkoutUrl);
    }
    // Expired or closed without payment.
    await ctx.runMutation(internal.payments.markOrderCancelled, {
      orderId: open.orderId,
    });
  }
  return null;
}

export const startCheckout = action({
  // Plain strings: carts kept in the browser can hold ids that no longer
  // exist, and those should get a clear message, not a validator error.
  args: {
    productIds: v.array(v.string()),
    /** Dollars, unless the customer picked another one. */
    currency: v.optional(currencyValidator),
  },
  returns: v.object({
    orderId: v.id("orders"),
    checkoutUrl: v.union(v.string(), v.null()),
  }),
  handler: async (
    ctx,
    args
  ): Promise<{ orderId: Id<"orders">; checkoutUrl: string | null }> => {
    const reused =
      ctx.realm === "demo"
        ? null
        : await settleOpenCheckouts(
            ctx,
            args.productIds,
            args.currency ?? DEFAULT_CURRENCY
          );
    if (reused) {
      return reused;
    }

    const order: PendingOrder = await ctx.runMutation(
      internal.payments.createPendingOrder,
      args
    );
    if (order.isFree || !order.destination) {
      return { orderId: order.orderId, checkoutUrl: null };
    }

    const siteUrl = getSiteUrl();
    try {
      if (order.currency === "NGN" && !order.holdsNaira) {
        await holdNaira(ctx, order.storeId, order.destination);
      }
      const session = await bachsRequest<BachsCheckoutSession>(
        ctx,
        "/v1/checkout-sessions",
        {
          method: "POST",
          idempotencyKey: `flik-order-${order.orderId}`,
          body: {
            pricing: {
              currency: order.currency,
              amount: formatMinorUnits(order.amountMinor),
            },
            ...paymentMethodsFor(order.currency),
            // Destination charge: the seller's share moves at settlement and
            // Flik keeps platform_fee. Never send X-Account-Id here.
            transfer_data: { destination: order.destination },
            platform_fee: formatMinorUnits(order.platformFeeMinor),
            reference: order.orderId,
            metadata: { order_id: order.orderId },
            customer: { email: order.buyerEmail, name: order.buyerName },
            success_url: `${siteUrl}/order/success?order=${order.orderId}`,
            cancel_url: `${siteUrl}/cart`,
          },
        }
      );
      if (!session.checkout_url) {
        throw new Error("Bachs returned no checkout URL");
      }
      await ctx.runMutation(internal.payments.attachCheckout, {
        orderId: order.orderId,
        checkoutId: session.checkout_id,
        checkoutUrl: session.checkout_url,
      });
      return { orderId: order.orderId, checkoutUrl: session.checkout_url };
    } catch (error) {
      await ctx.runMutation(internal.payments.markOrderFailed, {
        orderId: order.orderId,
      });
      console.error("Bachs checkout failed", error);
      fail(
        "CHECKOUT_FAILED",
        error instanceof BachsApiError && error.status < 500
          ? `We couldn't start checkout: ${error.message}`
          : "We couldn't start checkout. Try again in a moment."
      );
    }
  },
});

// ---------------------------------------------------------------------------
// Webhook (called from http.ts after the signature is checked)
// ---------------------------------------------------------------------------

export const handleBachsEvent = internalMutation({
  args: {
    eventId: v.string(),
    type: v.string(),
    account: v.optional(v.string()),
    data: v.any(),
  },
  returns: v.string(),
  handler: async (ctx, args) => {
    const seen = await ctx.db
      .query("bachs_events")
      .withIndex("by_event_id", (q) => q.eq("eventId", args.eventId))
      .first();
    if (seen) {
      return "duplicate";
    }
    await ctx.db.insert("bachs_events", {
      eventId: args.eventId,
      type: args.type,
      receivedAt: Date.now(),
    });

    if (args.type === "payout_destination.approved") {
      const usable = (args.data as { is_usable?: boolean } | null)?.is_usable;
      return usable && args.account
        ? await markPayoutsReady(ctx, args.account)
        : "ignored";
    }
    if (args.type !== "checkout.completed") {
      return "ignored";
    }
    const data = args.data as {
      checkout_id?: string;
      payment_status?: string;
      amount?: string;
      currency?: string;
      charge?: { id?: string } | null;
      metadata?: { order_id?: string } | null;
    };
    if (data.payment_status !== "paid" || !data.checkout_id) {
      return "not_paid";
    }

    return await markOrderPaid(ctx, {
      orderId: data.metadata?.order_id
        ? ctx.db.normalizeId("orders", data.metadata.order_id)
        : null,
      checkoutId: data.checkout_id,
      chargeId: data.charge?.id,
      amountMinor: parseMoney(data.amount),
      currency: data.currency ?? "",
    });
  },
});

// ---------------------------------------------------------------------------
// Order status for the buyer
// ---------------------------------------------------------------------------

const orderStatusValidator = v.union(
  v.literal("pending"),
  v.literal("paid"),
  v.literal("failed"),
  v.literal("cancelled")
);

export const getMyOrder = query({
  args: { orderId: v.string() },
  returns: v.union(
    v.object({
      _id: v.id("orders"),
      status: orderStatusValidator,
      amount: v.number(),
      currency: v.string(),
      storeName: v.optional(v.string()),
      items: v.array(
        v.object({ productId: v.id("products"), name: v.string() })
      ),
    }),
    v.null()
  ),
  handler: async (ctx, args) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    const orderId = ctx.db.normalizeId("orders", args.orderId);
    if (!(user && orderId)) {
      return null;
    }
    const order = await ctx.db.get(orderId);
    if (!order || order.buyerId !== user._id) {
      return null;
    }
    const store = await ctx.db.get(order.storeId);
    return {
      _id: order._id,
      status: order.status,
      amount: order.amountMinor / 100,
      currency: order.currency,
      storeName: store?.name,
      items: order.items.map((item) => ({
        productId: item.productId,
        name: item.name,
      })),
    };
  },
});

export const getOrderForSync = internalQuery({
  args: { orderId: v.id("orders") },
  handler: async (ctx, args) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    const order = await ctx.db.get(args.orderId);
    if (!(user && order) || order.buyerId !== user._id) {
      return null;
    }
    return { status: order.status, checkoutId: order.bachsCheckoutId };
  },
});

export const applyCheckoutSession = internalMutation({
  args: {
    orderId: v.id("orders"),
    checkoutId: v.string(),
    chargeId: v.optional(v.string()),
    amount: v.string(),
    currency: v.string(),
  },
  handler: async (ctx, args): Promise<PaidResult> =>
    await markOrderPaid(ctx, {
      orderId: args.orderId,
      checkoutId: args.checkoutId,
      chargeId: args.chargeId,
      amountMinor: parseMoney(args.amount),
      currency: args.currency,
    }),
});

/** Asks Bachs for the checkout's status, in case the webhook hasn't arrived. */
export const syncMyOrder = action({
  args: { orderId: v.id("orders") },
  returns: v.union(orderStatusValidator, v.null()),
  handler: async (ctx, args): Promise<OrderStatus | null> => {
    const order: { status: OrderStatus; checkoutId?: string } | null =
      await ctx.runQuery(internal.payments.getOrderForSync, args);
    if (!order) {
      return null;
    }
    if (order.status !== "pending" || !order.checkoutId) {
      return order.status;
    }
    const session = await bachsRequest<BachsCheckoutSession>(
      ctx,
      `/v1/checkout-sessions/${encodeURIComponent(order.checkoutId)}`
    );
    if (isCheckoutSessionPaid(session)) {
      const result: PaidResult = await ctx.runMutation(
        internal.payments.applyCheckoutSession,
        {
          orderId: args.orderId,
          checkoutId: session.checkout_id,
          chargeId: session.charge?.payment_id ?? session.charge?.id,
          amount: session.amount,
          currency: session.currency,
        }
      );
      return result === "paid" || result === "already_paid"
        ? "paid"
        : "pending";
    }
    return "pending";
  },
});

// ---------------------------------------------------------------------------
// Library
// ---------------------------------------------------------------------------

/** How many past orders the Purchases page shows. */
const MY_ORDERS_LIMIT = 50;

/** A buyer's paid orders, newest first, for the Purchases page. */
export const listMyOrders = query({
  args: {},
  returns: v.array(
    v.object({
      _id: v.id("orders"),
      amount: v.number(),
      currency: v.string(),
      items: v.array(
        v.object({ productId: v.id("products"), name: v.string() })
      ),
      paidAt: v.number(),
      storeName: v.optional(v.string()),
    })
  ),
  handler: async (ctx) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    if (!user) {
      return [];
    }
    const paid = await ctx.db
      .query("orders")
      .withIndex("by_buyer_id_status_paid_at", (q) =>
        q.eq("buyerId", user._id).eq("status", "paid")
      )
      .order("desc")
      .take(MY_ORDERS_LIMIT);

    return await Promise.all(
      paid.map(async (order) => {
        const store = await ctx.db.get(order.storeId);
        return {
          _id: order._id,
          amount: order.amountMinor / 100,
          currency: order.currency,
          items: order.items.map((item) => ({
            productId: item.productId,
            name: item.name,
          })),
          paidAt: order.paidAt ?? order.createdAt,
          storeName: store?.name,
        };
      })
    );
  },
});

/**
 * All-time totals for the buyer's paid orders. The list above stops at the
 * latest 50, so the overview counts from here instead. `spentMinor` is set
 * only when every order used one currency, since mixed totals don't add up.
 */
export const myOrderSummary = query({
  args: {},
  returns: v.object({
    count: v.number(),
    currency: v.optional(v.string()),
    spentMinor: v.optional(v.number()),
  }),
  handler: async (ctx) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    if (!user) {
      return { count: 0 };
    }
    let count = 0;
    let spentMinor = 0;
    const currencies = new Set<string>();
    for await (const order of ctx.db
      .query("orders")
      .withIndex("by_buyer_id_status_paid_at", (q) =>
        q.eq("buyerId", user._id).eq("status", "paid")
      )) {
      count += 1;
      // Free orders are saved in dollars, but nothing was spent on them.
      if (order.amountMinor > 0) {
        spentMinor += order.amountMinor;
        currencies.add(order.currency);
      }
    }
    if (currencies.size > 1) {
      return { count };
    }
    const [currency = DEFAULT_CURRENCY] = currencies;
    return { count, currency, spentMinor };
  },
});

/**
 * What the seller sold in naira, and in every other currency put together in
 * dollars, in the last 30 days. In kobo and cents,
 * counted the way checkout counts it, so Billing shows the fee checkout will
 * charge. It stops at the top level, so it's no use as a sales total.
 */
export const mySalesForFee = query({
  args: {},
  returns: v.object({ NGN: v.number(), USD: v.number() }),
  handler: async (ctx) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    if (!user) {
      return { NGN: 0, USD: 0 };
    }
    const now = Date.now();
    return {
      NGN: await soldLately(ctx, user._id, "NGN", now),
      USD: await soldLately(ctx, user._id, "USD", now),
    };
  },
});

export const listMyLibrary = query({
  args: {},
  returns: v.array(
    v.object({
      productId: v.id("products"),
      name: v.string(),
      slug: v.optional(v.string()),
      storeName: v.optional(v.string()),
      coverUrl: v.optional(v.string()),
      purchasedAt: v.number(),
      files: v.array(v.object({ fileName: v.string(), fileSize: v.number() })),
    })
  ),
  handler: async (ctx) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    if (!user) {
      return [];
    }
    const purchases = await ctx.db
      .query("purchases")
      .withIndex("by_buyer_id", (q) => q.eq("buyerId", user._id))
      .order("desc")
      .collect();

    const entries = await Promise.all(
      purchases.map(async (purchase) => {
        const product = await ctx.db.get(purchase.productId);
        if (!product) {
          return null;
        }
        const store = await ctx.db
          .query("stores")
          .withIndex("by_owner_id", (q) => q.eq("ownerId", product.userId))
          .first();
        const coverUrl = product.coverStorageId
          ? await ctx.storage.getUrl(product.coverStorageId)
          : null;
        return {
          productId: product._id,
          name: product.name,
          slug: product.slug,
          storeName: store?.name,
          coverUrl: coverUrl ?? undefined,
          purchasedAt: purchase.createdAt,
          files: product.files.map((file) => ({
            fileName: file.fileName,
            fileSize: file.fileSize,
          })),
        };
      })
    );
    return entries.filter((entry) => entry !== null);
  },
});

/** A download link, only for buyers who own the product (or its seller). */
/** Whether the signed-in visitor already has this product, so the product
 * page can offer the library instead of the cart. */
export const getMyProductAccess = query({
  args: { productId: v.string() },
  returns: v.union(v.literal("seller"), v.literal("owned"), v.null()),
  handler: async (ctx, args) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    const productId = ctx.db.normalizeId("products", args.productId);
    if (!(user && productId)) {
      return null;
    }
    const product = await ctx.db.get(productId);
    if (!product) {
      return null;
    }
    if (product.userId === user._id) {
      return "seller" as const;
    }
    const purchase = await ctx.db
      .query("purchases")
      .withIndex("by_buyer_id_product_id", (q) =>
        q.eq("buyerId", user._id).eq("productId", productId)
      )
      .first();
    return purchase ? ("owned" as const) : null;
  },
});

export const getMyDownloadUrl = query({
  args: { productId: v.id("products"), fileIndex: v.number() },
  returns: v.union(v.string(), v.null()),
  handler: async (ctx, args) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    if (!user) {
      return null;
    }
    const product = await ctx.db.get(args.productId);
    const file = product?.files[args.fileIndex];
    if (!(product && file)) {
      return null;
    }
    if (product.userId !== user._id) {
      const purchase = await ctx.db
        .query("purchases")
        .withIndex("by_buyer_id_product_id", (q) =>
          q.eq("buyerId", user._id).eq("productId", product._id)
        )
        .first();
      if (!purchase) {
        return null;
      }
    }
    return await ctx.storage.getUrl(file.storageId);
  },
});

// ---------------------------------------------------------------------------
// Seller payouts
// ---------------------------------------------------------------------------

export const getMyPayoutStatus = query({
  args: {},
  returns: v.object({
    hasStore: v.boolean(),
    /** A Bachs account exists for the store. */
    connected: v.boolean(),
    /** Bachs confirmed a bank (payout destination) was saved. */
    bankAdded: v.boolean(),
  }),
  handler: async (ctx) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    if (!user) {
      return { hasStore: false, connected: false, bankAdded: false };
    }
    const store = await ctx.db
      .query("stores")
      .withIndex("by_owner_id", (q) => q.eq("ownerId", user._id))
      .first();
    return {
      hasStore: !!store,
      connected: !!store?.bachsAccountId,
      bankAdded: !!store?.bachsPayoutsReady,
    };
  },
});

export const getMyStoreForPayouts = internalQuery({
  args: {},
  handler: async (ctx): Promise<PayoutStore | null> => {
    const user = await authComponent.safeGetAuthUser(ctx);
    if (!user) {
      return null;
    }
    const store = await ctx.db
      .query("stores")
      .withIndex("by_owner_id", (q) => q.eq("ownerId", user._id))
      .first();
    if (!store) {
      return null;
    }
    return {
      storeId: store._id,
      storeName: store.name,
      bachsAccountId: store.bachsAccountId ?? null,
      email: user.email,
      name: user.name,
    };
  },
});

export const saveBachsAccount = internalMutation({
  args: { storeId: v.id("stores"), bachsAccountId: v.string() },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.storeId, {
      bachsAccountId: args.bachsAccountId,
      updatedAt: Date.now(),
    });
  },
});

export const saveHoldsNaira = internalMutation({
  args: { storeId: v.id("stores") },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.storeId, {
      bachsHoldsNaira: true,
      updatedAt: Date.now(),
    });
  },
});

/**
 * Lets a seller's account keep naira. A new account holds dollars only, and
 * Bachs would turn naira sales into dollars. It's asked for on the way to the
 * bank page, and by a store's first naira checkout if that hasn't worked yet.
 */
async function holdNaira(
  ctx: ActionCtx,
  storeId: Id<"stores">,
  accountId: string
) {
  await bachsRequest(ctx, `/v1/accounts/${encodeURIComponent(accountId)}`, {
    method: "POST",
    body: { balance_currencies: { NGN: true } },
  });
  await ctx.runMutation(internal.payments.saveHoldsNaira, { storeId });
}

/**
 * Opens the seller's Bachs account (once) and returns a one-time link where
 * they add the bank account their earnings are paid to.
 */
export const startPayoutSetup = action({
  args: {},
  returns: v.object({ url: v.string() }),
  handler: async (ctx): Promise<{ url: string }> => {
    if (ctx.realm === "demo") {
      throw demoOff("Payout setup");
    }
    const store: PayoutStore | null = await ctx.runQuery(
      internal.payments.getMyStoreForPayouts,
      {}
    );
    if (!store) {
      fail("NO_STORE", "Open a store before setting up payouts.");
    }

    let accountId = store.bachsAccountId;
    if (!accountId) {
      const [firstName, ...rest] = (store.name || store.storeName).split(" ");
      const account = await bachsRequest<{ id: string }>(ctx, "/v1/accounts", {
        method: "POST",
        idempotencyKey: `flik-store-${store.storeId}`,
        body: {
          contact_email: store.email,
          display_name: store.storeName,
          first_name: firstName,
          last_name: rest.join(" ") || store.storeName,
          // Sellers are paid out to Nigerian banks for now.
          country: "NG",
          entity_type: "individual",
          capabilities: { payouts: { requested: true } },
          responsibilities: { losses: { collector: "platform" } },
          dashboard: "none",
        },
      });
      accountId = account.id;
      await ctx.runMutation(internal.payments.saveBachsAccount, {
        storeId: store.storeId,
        bachsAccountId: accountId,
      });
    }
    try {
      await holdNaira(ctx, store.storeId, accountId);
    } catch (error) {
      // The seller can still add a bank. Their first naira checkout asks again.
      console.error("Bachs didn't turn on a naira balance", {
        accountId,
        error,
      });
    }

    const siteUrl = getSiteUrl();
    const link = await bachsRequest<{ url: string }>(
      ctx,
      `/v1/accounts/${encodeURIComponent(accountId)}/account-links`,
      {
        method: "POST",
        body: {
          type: "payout_destination",
          refresh_url: `${siteUrl}/sell/payouts?bank=refresh`,
          return_url: `${siteUrl}/sell/payouts?bank=done`,
        },
      }
    );
    return { url: link.url };
  },
});

export const savePayoutsReady = internalMutation({
  args: { bachsAccountId: v.string() },
  handler: async (ctx, args) => {
    await markPayoutsReady(ctx, args.bachsAccountId);
  },
});

/**
 * Asks Bachs whether the seller has saved a usable bank. Called when they come
 * back from the bank page, in case the webhook hasn't arrived yet.
 */
export const refreshPayoutStatus = action({
  args: {},
  returns: v.boolean(),
  handler: async (ctx): Promise<boolean> => {
    if (ctx.realm === "demo") {
      return true;
    }
    const store: PayoutStore | null = await ctx.runQuery(
      internal.payments.getMyStoreForPayouts,
      {}
    );
    if (!store?.bachsAccountId) {
      return false;
    }
    const result = await bachsRequest<{
      destinations?: Array<{ is_usable?: boolean }>;
    }>(ctx, "/v1/payouts/destinations", { accountId: store.bachsAccountId });
    const ready = (result.destinations ?? []).some(
      (destination) => destination.is_usable
    );
    if (ready) {
      await ctx.runMutation(internal.payments.savePayoutsReady, {
        bachsAccountId: store.bachsAccountId,
      });
    }
    return ready;
  },
});
