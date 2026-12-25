/**
 * The bell's feed, built from real orders: sales for a seller and ready
 * purchases for a buyer. Nothing is stored per item; one timestamp on the
 * profile says what has been seen.
 */
import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import { authComponent } from "./auth";
import type { QueryCtx } from "./lib/functions";
import { mutation, query } from "./lib/functions";
import { getPerson } from "./lib/people";

/** How far back the bell looks, per side, and the most the page can ask for. */
const FEED_LIMIT = 20;
const MAX_FEED = 200;

const itemValidator = v.object({
  amountMinor: v.number(),
  at: v.number(),
  /** The first item's category, for its box. */
  category: v.optional(v.string()),
  coverUrl: v.optional(v.string()),
  currency: v.string(),
  /** What Flik keeps of a sale. */
  feeMinor: v.optional(v.number()),
  href: v.string(),
  id: v.string(),
  kind: v.union(v.literal("sale"), v.literal("purchase")),
  /** Who bought (for a sale) or which store sold (for a purchase). */
  party: v.string(),
  /** The first item's name, with "and N more" when the order holds more. */
  product: v.string(),
});

function productLine(items: { name: string }[]) {
  const [first] = items;
  if (!first) {
    return "An order";
  }
  return items.length > 1
    ? `${first.name} and ${items.length - 1} more`
    : first.name;
}

/** What each order's first product looks like on a shelf. */
async function boxesFor(ctx: QueryCtx, orders: Doc<"orders">[]) {
  const ids = new Set(
    orders.flatMap((order) => order.items[0]?.productId ?? [])
  );
  const boxes = await Promise.all(
    [...ids].map(async (id) => {
      const product = await ctx.db.get(id);
      const cover = product?.coverStorageId
        ? await ctx.storage.getUrl(product.coverStorageId)
        : null;
      return [
        id as string,
        { category: product?.category, coverUrl: cover ?? undefined },
      ] as const;
    })
  );
  return new Map(boxes);
}

/** The signed-in person's notifications, newest first. */
export const listMine = query({
  args: { limit: v.optional(v.number()) },
  returns: v.object({
    items: v.array(itemValidator),
    /** There may be older ones than these. */
    more: v.optional(v.boolean()),
    seenAt: v.number(),
  }),
  handler: async (ctx, args) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    if (!user) {
      return { items: [], seenAt: 0 };
    }
    const limit = Math.min(
      MAX_FEED,
      Math.max(1, Math.floor(args.limit ?? FEED_LIMIT))
    );
    const profile = await ctx.db
      .query("profiles")
      .withIndex("by_user_id", (q) => q.eq("userId", user._id))
      .first();

    const sales = await ctx.db
      .query("orders")
      .withIndex("by_seller_id_status_paid_at", (q) =>
        q.eq("sellerId", user._id).eq("status", "paid")
      )
      .order("desc")
      .take(limit);
    const purchases = await ctx.db
      .query("orders")
      .withIndex("by_buyer_id_status_paid_at", (q) =>
        q.eq("buyerId", user._id).eq("status", "paid")
      )
      .order("desc")
      .take(limit);

    const buyerNames = new Map<string, string>();
    for (const order of sales) {
      if (!buyerNames.has(order.buyerId)) {
        // biome-ignore lint/performance/noAwaitInLoops: one lookup per distinct buyer
        const buyer = await getPerson(ctx, order.buyerId);
        buyerNames.set(order.buyerId, buyer?.name || "A customer");
      }
    }
    const storeNames = new Map<string, string>();
    for (const order of purchases) {
      if (!storeNames.has(order.storeId)) {
        // biome-ignore lint/performance/noAwaitInLoops: one lookup per distinct store
        const store = await ctx.db.get(order.storeId);
        storeNames.set(order.storeId, store?.name ?? "A Flik store");
      }
    }

    const boxes = await boxesFor(ctx, [...sales, ...purchases]);

    const items: Infer<typeof itemValidator>[] = [
      ...sales.map((order) => ({
        ...boxes.get(order.items[0]?.productId ?? ""),
        amountMinor: order.amountMinor,
        at: order.paidAt ?? order.createdAt,
        currency: order.currency,
        feeMinor: order.platformFeeMinor,
        href: `/sell/customers?customer=${order.buyerId}`,
        id: `sale-${order._id}`,
        kind: "sale" as const,
        party: buyerNames.get(order.buyerId) ?? "A customer",
        product: productLine(order.items),
      })),
      ...purchases.map((order) => ({
        ...boxes.get(order.items[0]?.productId ?? ""),
        amountMinor: order.amountMinor,
        at: order.paidAt ?? order.createdAt,
        currency: order.currency,
        href: "/buy/library",
        id: `purchase-${order._id}`,
        kind: "purchase" as const,
        party: storeNames.get(order.storeId) ?? "A Flik store",
        product: productLine(order.items),
      })),
    ].sort((a, b) => b.at - a.at);

    return {
      items,
      more:
        limit < MAX_FEED &&
        (sales.length === limit || purchases.length === limit),
      seenAt: profile?.notificationsSeenAt ?? 0,
    };
  },
});

/** Marks everything up to now as seen. */
export const markAllSeen = mutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    if (!user) {
      throw new Error("Not authenticated");
    }
    const profile = await ctx.db
      .query("profiles")
      .withIndex("by_user_id", (q) => q.eq("userId", user._id))
      .first();
    const now = Date.now();
    if (profile) {
      await ctx.db.patch(profile._id, {
        notificationsSeenAt: now,
        updatedAt: now,
      });
    } else {
      // Buyers can check out before onboarding, so they may have no profile
      // yet. Start one that only remembers this, without finishing onboarding.
      await ctx.db.insert("profiles", {
        createdAt: now,
        notificationsSeenAt: now,
        updatedAt: now,
        userId: user._id,
      });
    }
    return null;
  },
});
