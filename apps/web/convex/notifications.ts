/**
 * The bell's feed, built from real orders: sales for a seller and ready
 * purchases for a buyer. Nothing is stored per item; one timestamp on the
 * profile says what has been seen.
 */
import { v } from "convex/values";
import { authComponent } from "./auth";
import { mutation, query } from "./lib/functions";
import { getPerson } from "./lib/people";

/** How far back the bell looks, per side. */
const FEED_LIMIT = 20;

const itemValidator = v.object({
  amountMinor: v.number(),
  at: v.number(),
  currency: v.string(),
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

/** The signed-in person's notifications, newest first. */
export const listMine = query({
  args: {},
  returns: v.object({
    items: v.array(itemValidator),
    seenAt: v.number(),
  }),
  handler: async (ctx) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    if (!user) {
      return { items: [], seenAt: 0 };
    }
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
      .take(FEED_LIMIT);
    const purchases = await ctx.db
      .query("orders")
      .withIndex("by_buyer_id_status_paid_at", (q) =>
        q.eq("buyerId", user._id).eq("status", "paid")
      )
      .order("desc")
      .take(FEED_LIMIT);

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

    const items = [
      ...sales.map((order) => ({
        amountMinor: order.amountMinor,
        at: order.paidAt ?? order.createdAt,
        currency: order.currency,
        href: `/sell/customers?customer=${order.buyerId}`,
        id: `sale-${order._id}`,
        kind: "sale" as const,
        party: buyerNames.get(order.buyerId) ?? "A customer",
        product: productLine(order.items),
      })),
      ...purchases.map((order) => ({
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

    return { items, seenAt: profile?.notificationsSeenAt ?? 0 };
  },
});

/**
 * Marks everything up to `upTo` as seen: the newest item on the person's
 * screen, so one that arrives as they click still shows as new.
 */
export const markAllSeen = mutation({
  args: { upTo: v.optional(v.number()) },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    if (!user) {
      throw new Error("Not authenticated");
    }
    const profile = await ctx.db
      .query("profiles")
      .withIndex("by_user_id", (q) => q.eq("userId", user._id))
      .first();
    const now = Date.now();
    const seenAt = Math.max(
      profile?.notificationsSeenAt ?? 0,
      Math.min(args.upTo ?? now, now)
    );
    if (profile) {
      await ctx.db.patch(profile._id, {
        notificationsSeenAt: seenAt,
        updatedAt: now,
      });
    } else {
      // Buyers can check out before onboarding, so they may have no profile
      // yet. Start one that only remembers this, without finishing onboarding.
      await ctx.db.insert("profiles", {
        createdAt: now,
        notificationsSeenAt: seenAt,
        updatedAt: now,
        userId: user._id,
      });
    }
    return null;
  },
});
