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
  computePlatformFee,
  DEFAULT_CURRENCY,
  formatMinorUnits,
  isCheckoutSessionPaid,
  isPaymentInFlight,
  parseMoney,
  STARTER_FEE_RATE,
  toMinorUnits,
} from "./lib/bachs";
import type { ActionCtx, MutationCtx } from "./lib/functions";
import {
  action,
  internalMutation,
  internalQuery,
  query,
} from "./lib/functions";
import { getPerson } from "./lib/people";
import { demoOff } from "./lib/realm";
import { filesForBuyer } from "./lib/uploads";

const MAX_ITEMS_PER_ORDER = 20;

function fail(
  code: string,
  message: string,
  extra: Record<string, string> = {}
): never {
  throw new ConvexError({ code, message, ...extra });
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

/**
 * Adds the order's products to the buyer's library. Returns false when the
 * buyer already had one of them, which means they have paid for it twice.
 */
async function grantOrder(
  ctx: MutationCtx,
  order: Doc<"orders">
): Promise<boolean> {
  const now = Date.now();
  // Items are unique per order, so each can be granted independently.
  const grantItem = async (item: Doc<"orders">["items"][number]) => {
    const owned = await ctx.db
      .query("purchases")
      .withIndex("by_buyer_id_product_id", (q) =>
        q.eq("buyerId", order.buyerId).eq("productId", item.productId)
      )
      .first();
    if (owned) {
      return false;
    }
    await ctx.db.insert("purchases", {
      buyerId: order.buyerId,
      productId: item.productId,
      orderId: order._id,
      createdAt: now,
    });
    const product = await ctx.db.get(item.productId);
    if (product) {
      await ctx.db.patch(product._id, { sales: (product.sales ?? 0) + 1 });
    }
    return true;
  };
  const granted = await Promise.all(order.items.map(grantItem));
  return granted.every(Boolean);
}

type PaidResult = "paid" | "already_paid" | "mismatch" | "not_found";
type OrderStatus = Doc<"orders">["status"];

interface PendingOrder {
  amountMinor: number;
  buyerEmail: string;
  buyerName: string;
  currency: string;
  destination: string | null;
  isFree: boolean;
  orderId: Id<"orders">;
  platformFeeMinor: number;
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
    await ctx.db.patch(order._id, { review: "amount_mismatch" });
    return "mismatch";
  }

  const now = Date.now();
  await ctx.db.patch(order._id, {
    status: "paid",
    bachsCheckoutId: args.checkoutId,
    bachsChargeId: args.chargeId,
    paidAt: now,
    review: undefined,
    updatedAt: now,
  });
  const allNew = await grantOrder(ctx, { ...order, status: "paid" });
  if (!allNew) {
    // An expired checkout can still be paid, so a buyer who started again can
    // end up paying twice. Bachs can't refund every payment method, so a
    // person decides what happens next.
    console.error("Buyer paid twice for the same product", {
      orderId: order._id,
      checkoutId: args.checkoutId,
    });
    await ctx.db.patch(order._id, { review: "duplicate_payment" });
  }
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

/** The buyer pays the total they were shown, or is told the new one. */
function assertExpectedTotal(amountMinor: number, expected?: number) {
  if (expected !== undefined && expected !== amountMinor) {
    fail(
      "PRICE_CHANGED",
      `A price in your cart has changed. The total is now $${formatMinorUnits(amountMinor)}. Check it, then pay again.`
    );
  }
}

export const createPendingOrder = internalMutation({
  // Plain strings: carts kept in the browser can hold ids that no longer
  // exist, and those should get a clear message, not a validator error.
  args: {
    productIds: v.array(v.string()),
    expectedAmountMinor: v.optional(v.number()),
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
    // A seller whose account was deleted can't be paid.
    const seller = await getPerson(ctx, sellerId);
    if (!seller || store?.status !== "active") {
      fail("STORE_UNAVAILABLE", "This store isn't open right now.");
    }

    // Prices come from the database, never from the browser.
    const items = available.map((product) => ({
      productId: product._id,
      name: product.name,
      price: product.price,
    }));
    const amountMinor = items.reduce(
      (sum, item) => sum + toMinorUnits(item.price),
      0
    );
    assertExpectedTotal(amountMinor, args.expectedAmountMinor);
    const isFree = amountMinor === 0;
    // Demo checkout is pretend: the order is paid on the spot and no money
    // moves, so it never needs the seller's Bachs account.
    const paidNow = isFree || ctx.realm === "demo";

    if (!(paidNow || store.bachsAccountId)) {
      fail(
        "SELLER_NOT_CONNECTED",
        "This store hasn't set up payouts yet, so it can't take payments."
      );
    }

    // startCheckout settles the buyer's earlier checkouts first, so a pending
    // order that overlaps this cart here was started in another tab just now.
    const wanted = new Set(productIds);
    const pending = await ctx.db
      .query("orders")
      .withIndex("by_buyer_id", (q) => q.eq("buyerId", buyer._id))
      .filter((q) => q.eq(q.field("status"), "pending"))
      .collect();
    if (
      pending.some((pendingOrder) =>
        pendingOrder.items.some((item) => wanted.has(item.productId))
      )
    ) {
      fail(
        "CHECKOUT_IN_PROGRESS",
        "Checkout is already opening for this in another tab. Finish it there, or try again in a minute."
      );
    }

    const now = Date.now();
    const orderId = await ctx.db.insert("orders", {
      buyerId: buyer._id,
      sellerId,
      storeId: store._id,
      items,
      currency: DEFAULT_CURRENCY,
      amountMinor,
      platformFeeMinor: isFree
        ? 0
        : computePlatformFee(amountMinor, STARTER_FEE_RATE),
      feeRate: STARTER_FEE_RATE,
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
      currency: order.currency,
      destination: store.bachsAccountId ?? null,
      buyerEmail: buyer.email,
      buyerName: buyer.name,
      storeName: store.name,
    };
  },
});

/**
 * Saves the Bachs page on its order. Returns false when the order was released
 * while Bachs was still answering: another tab has its own checkout by then,
 * so this page must never reach the buyer.
 */
export const attachCheckout = internalMutation({
  args: {
    orderId: v.id("orders"),
    checkoutId: v.string(),
    checkoutUrl: v.string(),
  },
  handler: async (ctx, args): Promise<boolean> => {
    const order = await ctx.db.get(args.orderId);
    if (order?.status !== "pending") {
      return false;
    }
    await ctx.db.patch(args.orderId, {
      bachsCheckoutId: args.checkoutId,
      bachsCheckoutUrl: args.checkoutUrl,
      updatedAt: Date.now(),
    });
    return true;
  },
});

interface OpenOrder {
  amountMinor: number;
  checkoutId: string | null;
  checkoutUrl: string | null;
  createdAt: number;
  orderId: Id<"orders">;
  sameItems: boolean;
}

/** The buyer's unpaid orders that share a product with this cart. */
export const findOpenOrdersForCart = internalQuery({
  args: { productIds: v.array(v.string()) },
  handler: async (ctx, args): Promise<OpenOrder[]> => {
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
        amountMinor: order.amountMinor,
        checkoutId: order.bachsCheckoutId ?? null,
        checkoutUrl: order.bachsCheckoutUrl ?? null,
        createdAt: order.createdAt,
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

/**
 * Releases an order that never got a Bachs page. Returns false when it has one
 * after all (it arrived just now), so the caller looks at that page instead.
 */
export const releaseUnstartedOrder = internalMutation({
  args: { orderId: v.id("orders") },
  handler: async (ctx, args): Promise<boolean> => {
    const order = await ctx.db.get(args.orderId);
    if (order?.status !== "pending" || order.bachsCheckoutId) {
      return false;
    }
    await ctx.db.patch(args.orderId, {
      status: "cancelled",
      updatedAt: Date.now(),
    });
    return true;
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

interface OpenCheckout {
  checkoutUrl: string;
  orderId: Id<"orders">;
}

/** The page of a checkout that can still be paid, or a refusal linking to it. */
function reuseOpenCheckout(
  open: OpenOrder,
  checkoutUrl: string | null,
  expectedAmountMinor: number | undefined
): OpenCheckout {
  // Still payable, so never released: Bachs has no way to close it.
  if (!(open.sameItems && checkoutUrl)) {
    fail(
      "CHECKOUT_OPEN",
      "You already have a checkout open with some of these products. Finish or leave that one first.",
      checkoutUrl ? { checkoutUrl } : {}
    );
  }
  if (
    expectedAmountMinor !== undefined &&
    expectedAmountMinor !== open.amountMinor
  ) {
    fail(
      "CHECKOUT_OPEN",
      `You already have a checkout open for this at $${formatMinorUnits(open.amountMinor)}, from before the price changed. Finish that one, or try again in an hour.`,
      { checkoutUrl }
    );
  }
  return { orderId: open.orderId, checkoutUrl };
}

/**
 * Settles one earlier order: "settled" when it no longer blocks a new one,
 * "changed" when it moved while we looked, or its page when it's still open.
 */
async function settleOrder(
  ctx: ActionCtx,
  open: OpenOrder,
  expectedAmountMinor: number | undefined
): Promise<OpenCheckout | "changed" | "settled"> {
  if (!open.checkoutId) {
    if (Date.now() - open.createdAt < STALE_UNSTARTED_ORDER_MS) {
      fail(
        "CHECKOUT_IN_PROGRESS",
        "Checkout is already opening for this in another tab. Finish it there, or try again in a minute."
      );
    }
    const released: boolean = await ctx.runMutation(
      internal.payments.releaseUnstartedOrder,
      { orderId: open.orderId }
    );
    return released ? "settled" : "changed";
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
    return "settled";
  }
  if (session.status === "open") {
    return reuseOpenCheckout(
      open,
      session.checkout_url ?? open.checkoutUrl,
      expectedAmountMinor
    );
  }
  if (isPaymentInFlight(session)) {
    // The page has closed but the money is on its way, so a second checkout
    // here would charge the buyer twice.
    fail(
      "PAYMENT_PROCESSING",
      "Your payment for this is still on its way. Your downloads appear in your library when it arrives."
    );
  }
  // Expired or closed without payment.
  await ctx.runMutation(internal.payments.markOrderCancelled, {
    orderId: open.orderId,
  });
  return "settled";
}

/**
 * One open checkout per product: a second tab or a retry gets the same Bachs
 * page back instead of a second one it could also pay. Earlier checkouts that
 * were paid are recorded; expired or abandoned ones are cancelled.
 */
async function settleOpenCheckouts(
  ctx: ActionCtx,
  productIds: string[],
  expectedAmountMinor?: number
): Promise<OpenCheckout | null> {
  const openOrders: OpenOrder[] = await ctx.runQuery(
    internal.payments.findOpenOrdersForCart,
    { productIds }
  );
  for (const open of openOrders) {
    // biome-ignore lint/performance/noAwaitInLoops: a buyer has few open orders, settled one by one
    const result = await settleOrder(ctx, open, expectedAmountMinor);
    if (result === "changed") {
      return await settleOpenCheckouts(ctx, productIds, expectedAmountMinor);
    }
    if (result !== "settled") {
      return result;
    }
  }
  return null;
}

export const startCheckout = action({
  // Plain strings: carts kept in the browser can hold ids that no longer
  // exist, and those should get a clear message, not a validator error.
  args: {
    productIds: v.array(v.string()),
    /** The total the buyer was shown, so a changed price is never a surprise. */
    expectedAmountMinor: v.optional(v.number()),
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
            args.expectedAmountMinor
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
    let checkoutUrl: string;
    let attached: boolean;
    try {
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
      checkoutUrl = session.checkout_url;
      attached = await ctx.runMutation(internal.payments.attachCheckout, {
        orderId: order.orderId,
        checkoutId: session.checkout_id,
        checkoutUrl,
      });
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
    if (!attached) {
      fail(
        "CHECKOUT_REPLACED",
        "Checkout for this was opened again in another tab. Finish it there, or try again."
      );
    }
    return { orderId: order.orderId, checkoutUrl };
  },
});

// ---------------------------------------------------------------------------
// Webhook (called from http.ts after the signature is checked)
// ---------------------------------------------------------------------------

async function applyBachsEvent(
  ctx: MutationCtx,
  args: { account?: string; data: unknown; type: string }
): Promise<string> {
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
}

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
    // A payment that didn't match its order is checked again each time Bachs
    // resends it, so it's never dropped.
    if (seen && seen.outcome !== "mismatch") {
      return "duplicate";
    }
    const outcome = await applyBachsEvent(ctx, args);
    if (seen) {
      await ctx.db.patch(seen._id, { outcome });
    } else {
      await ctx.db.insert("bachs_events", {
        eventId: args.eventId,
        type: args.type,
        receivedAt: Date.now(),
        outcome,
      });
    }
    return outcome;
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
      /** The buyer had already paid for something in this order. */
      paidTwice: v.boolean(),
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
      paidTwice: order.review === "duplicate_payment",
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

/** Payments that need a person: mismatched amounts and double payments. */
export const listPaymentsToReview = internalQuery({
  args: {},
  handler: async (ctx) => {
    const perReason = await Promise.all(
      (["amount_mismatch", "duplicate_payment"] as const).map((review) =>
        ctx.db
          .query("orders")
          .withIndex("by_review", (q) => q.eq("review", review))
          .collect()
      )
    );
    return perReason.flat();
  },
});

/**
 * Asks Bachs for the checkout's status, in case the webhook hasn't arrived. A
 * cancelled order is checked too: its page can still be paid late.
 */
export const syncMyOrder = action({
  args: { orderId: v.id("orders") },
  returns: v.union(orderStatusValidator, v.null()),
  handler: async (ctx, args): Promise<OrderStatus | null> => {
    const order: { status: OrderStatus; checkoutId?: string } | null =
      await ctx.runQuery(internal.payments.getOrderForSync, args);
    if (!order) {
      return null;
    }
    if (order.status === "paid" || !order.checkoutId) {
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
    return order.status;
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
      spentMinor += order.amountMinor;
      currencies.add(order.currency);
    }
    const [currency] = [...currencies];
    return currencies.size === 1 && currency
      ? { count, currency, spentMinor }
      : { count };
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
        const files = await filesForBuyer(ctx, product, purchase);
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
          files: files.map((file) => ({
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
    if (!product) {
      return null;
    }
    let { files }: { files: Array<{ storageId: Id<"_storage"> }> } = product;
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
      files = await filesForBuyer(ctx, product, purchase);
    }
    const file = files[args.fileIndex];
    return file ? await ctx.storage.getUrl(file.storageId) : null;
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
