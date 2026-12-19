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
import type { MutationCtx } from "./_generated/server";
import {
  action,
  internalMutation,
  internalQuery,
  query,
} from "./_generated/server";
import { authComponent } from "./auth";
import type { BachsCheckoutSession } from "./lib/bachs";
import {
  BachsApiError,
  bachsRequest,
  computePlatformFee,
  DEFAULT_CURRENCY,
  formatMinorUnits,
  parseMoney,
  STARTER_FEE_RATE,
  toMinorUnits,
} from "./lib/bachs";

const MAX_ITEMS_PER_ORDER = 20;

function fail(code: string, message: string): never {
  throw new ConvexError({ code, message });
}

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

// ---------------------------------------------------------------------------
// Checkout
// ---------------------------------------------------------------------------

export const createPendingOrder = internalMutation({
  // Plain strings: carts kept in the browser can hold ids that no longer
  // exist, and those should get a clear message, not a validator error.
  args: { productIds: v.array(v.string()) },
  handler: async (ctx, args): Promise<PendingOrder> => {
    const buyer = await authComponent.getAuthUser(ctx);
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
    const isFree = amountMinor === 0;

    if (!(isFree || store.bachsAccountId)) {
      fail(
        "SELLER_NOT_CONNECTED",
        "This store hasn't set up payouts yet, so it can't take payments."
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
      status: isFree ? "paid" : "pending",
      createdAt: now,
      updatedAt: now,
      paidAt: isFree ? now : undefined,
    });

    const order = await ctx.db.get(orderId);
    if (!order) {
      throw new Error("Order was not saved");
    }
    if (isFree) {
      await grantOrder(ctx, order);
    }

    return {
      orderId,
      isFree,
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

export const attachCheckout = internalMutation({
  args: { orderId: v.id("orders"), checkoutId: v.string() },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.orderId, {
      bachsCheckoutId: args.checkoutId,
      updatedAt: Date.now(),
    });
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

export const startCheckout = action({
  // Plain strings: carts kept in the browser can hold ids that no longer
  // exist, and those should get a clear message, not a validator error.
  args: { productIds: v.array(v.string()) },
  returns: v.object({
    orderId: v.id("orders"),
    checkoutUrl: v.union(v.string(), v.null()),
  }),
  handler: async (
    ctx,
    args
  ): Promise<{ orderId: Id<"orders">; checkoutUrl: string | null }> => {
    const order: PendingOrder = await ctx.runMutation(
      internal.payments.createPendingOrder,
      args
    );
    if (order.isFree || !order.destination) {
      return { orderId: order.orderId, checkoutUrl: null };
    }

    const siteUrl = getSiteUrl();
    try {
      const session = await bachsRequest<BachsCheckoutSession>(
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
      await ctx.runMutation(internal.payments.attachCheckout, {
        orderId: order.orderId,
        checkoutId: session.checkout_id,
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
    const user = await authComponent.getAuthUser(ctx);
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
      `/v1/checkout-sessions/${encodeURIComponent(order.checkoutId)}`
    );
    if (session.status === "completed" && session.payment_status === "paid") {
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
    connected: v.boolean(),
  }),
  handler: async (ctx) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    if (!user) {
      return { hasStore: false, connected: false };
    }
    const store = await ctx.db
      .query("stores")
      .withIndex("by_owner_id", (q) => q.eq("ownerId", user._id))
      .first();
    return { hasStore: !!store, connected: !!store?.bachsAccountId };
  },
});

export const getMyStoreForPayouts = internalQuery({
  args: {},
  handler: async (ctx): Promise<PayoutStore | null> => {
    const user = await authComponent.getAuthUser(ctx);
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
      const account = await bachsRequest<{ id: string }>("/v1/accounts", {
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
      `/v1/accounts/${encodeURIComponent(accountId)}/account-links`,
      {
        method: "POST",
        body: {
          type: "payout_destination",
          refresh_url: `${siteUrl}/dashboard/payouts?bank=refresh`,
          return_url: `${siteUrl}/dashboard/payouts?bank=done`,
        },
      }
    );
    return { url: link.url };
  },
});
