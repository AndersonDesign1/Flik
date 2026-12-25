/**
 * Who is in a store right now, and how today is going.
 *
 * A visitor's browser says "still here" every so often with a random id that
 * it forgets after half an hour away. No name, account or address is kept.
 * Looking, carts and checkouts come from those beats; what was bought only
 * ever comes from paid orders.
 */
import type { Infer } from "convex/values";
import { v } from "convex/values";
import { rateLimit } from "convex-helpers/server/rateLimit";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { demoPeople, demoToday } from "./lib/demo/live";
import type { MutationCtx, QueryCtx } from "./lib/functions";
import { internalMutation, mutation, query } from "./lib/functions";

/** Someone counts as here until they've been quiet for two and a half beats. */
export const HERE_MS = 75_000;
/** The same news twice this quickly isn't written down again. */
const SAME_MS = 10_000;
/** New visitors one store can count. `beat` is open to anyone. */
const NEW_VISITS = {
  capacity: 300,
  kind: "token bucket",
  period: 60_000,
  rate: 120,
} as const;
const DAY_MS = 24 * 60 * 60 * 1000;
/** Rows older than this are deleted; the dashboard only shows today. */
const KEEP_MS = 2 * DAY_MS;
const MAX_HERE = 500;
const MAX_SHOWN = 60;
const MAX_VISITS = 2000;
const MAX_ORDERS = 1000;
const MAX_CART = 20;
const MAX_SOURCES = 5;
const PURGE_BATCH = 500;

const VISIT_ID = /^[\w-]{16,64}$/u;
const SOURCE = /^[a-z0-9.-]{1,80}$/u;

const stageValidator = v.union(
  v.literal("looking"),
  v.literal("cart"),
  v.literal("checkout")
);
type Stage = "looking" | "cart" | "checkout";
const RANK: Record<Stage, number> = { looking: 0, cart: 1, checkout: 2 };

async function storeOf(ctx: MutationCtx, ownerId: string) {
  const store = await ctx.db
    .query("stores")
    .withIndex("by_owner_id", (q) => q.eq("ownerId", ownerId))
    .first();
  return store?.status === "active" ? store : null;
}

async function activeProduct(ctx: MutationCtx, value: string) {
  const id = ctx.db.normalizeId("products", value);
  const product = id ? await ctx.db.get(id) : null;
  return product?.status === "active" ? product : null;
}

interface Spot {
  cart: Id<"products">[];
  productId?: Id<"products">;
  stage: Stage;
  store: Doc<"stores">;
}

/** Notes where someone is in one store, and how far this visit has got. */
async function markSpot(
  ctx: MutationCtx,
  visitId: string,
  spot: Spot,
  source: string
) {
  const now = Date.now();
  const storeId = spot.store._id;
  const here = await ctx.db
    .query("store_presence")
    .withIndex("by_visit_id_store_id", (q) =>
      q.eq("visitId", visitId).eq("storeId", storeId)
    )
    .first();
  const at = {
    cart: spot.cart,
    productId: spot.productId,
    seenAt: now,
    stage: spot.stage,
  };
  if (here) {
    const isSame =
      now - here.seenAt < SAME_MS &&
      here.stage === at.stage &&
      here.productId === at.productId &&
      here.cart.join() === at.cart.join();
    if (isSame) {
      return;
    }
    await ctx.db.patch(here._id, at);
  } else {
    const { ok } = await rateLimit(ctx, {
      config: NEW_VISITS,
      key: storeId,
      name: "newVisit",
    });
    if (!ok) {
      return;
    }
    await ctx.db.insert("store_presence", {
      ...at,
      startedAt: now,
      storeId,
      visitId,
    });
  }
  if (here && RANK[here.stage] >= RANK[spot.stage]) {
    return;
  }

  const visit = await ctx.db
    .query("store_visits")
    .withIndex("by_visit_id_store_id", (q) =>
      q.eq("visitId", visitId).eq("storeId", storeId)
    )
    .first();
  const cartAt = RANK[spot.stage] >= RANK.cart ? now : undefined;
  const checkoutAt = spot.stage === "checkout" ? now : undefined;
  if (visit) {
    await ctx.db.patch(visit._id, {
      cartAt: visit.cartAt ?? cartAt,
      checkoutAt: visit.checkoutAt ?? checkoutAt,
    });
  } else {
    await ctx.db.insert("store_visits", {
      cartAt,
      checkoutAt,
      source,
      startedAt: now,
      storeId,
      visitId,
    });
  }
}

const placeValidator = v.union(
  v.object({ kind: v.literal("store"), slug: v.string() }),
  v.object({ kind: v.literal("product"), slugOrId: v.string() }),
  v.object({ kind: v.literal("cart") }),
  v.object({ kind: v.literal("checkout") })
);

/** The cart's products that are really for sale, by who sells them. */
async function cartsBySeller(ctx: MutationCtx, cart: string[]) {
  const products = await Promise.all(
    [...new Set(cart)].slice(0, MAX_CART).map((id) => activeProduct(ctx, id))
  );
  const carts = new Map<string, Id<"products">[]>();
  for (const product of products) {
    if (product) {
      carts.set(product.userId, [
        ...(carts.get(product.userId) ?? []),
        product._id,
      ]);
    }
  }
  return carts;
}

/** The store and product that a store or product page belongs to. */
async function openPage(
  ctx: MutationCtx,
  place: Extract<Infer<typeof placeValidator>, { kind: "product" | "store" }>
) {
  if (place.kind === "store") {
    const slug = place.slug.trim().toLowerCase();
    const store = await ctx.db
      .query("stores")
      .withIndex("by_slug", (q) => q.eq("slug", slug))
      .first();
    return store?.status === "active" ? { store } : null;
  }
  const slug = place.slugOrId.trim().toLowerCase();
  const product =
    (await activeProduct(ctx, place.slugOrId)) ??
    (await ctx.db
      .query("products")
      .withIndex("by_slug", (q) => q.eq("slug", slug))
      .first());
  if (product?.status !== "active") {
    return null;
  }
  const store = await storeOf(ctx, product.userId);
  return store ? { productId: product._id, store } : null;
}

/** Every store this visitor counts in. The bag page can hold several. */
async function findSpots(
  ctx: MutationCtx,
  place: Infer<typeof placeValidator>,
  cartIds: string[]
): Promise<Spot[]> {
  const carts = await cartsBySeller(ctx, cartIds);
  if (place.kind === "store" || place.kind === "product") {
    const page = await openPage(ctx, place);
    const cart = (page && carts.get(page.store.ownerId)) ?? [];
    return page
      ? [{ ...page, cart, stage: cart.length > 0 ? "cart" : "looking" }]
      : [];
  }
  // The checkout page takes one store at a time, so with more in the bag
  // nobody is about to pay yet.
  const stage = carts.size > 1 ? "cart" : place.kind;
  const spots: Spot[] = [];
  for (const [ownerId, cart] of carts) {
    // biome-ignore lint/performance/noAwaitInLoops: one lookup per store in the cart
    const store = await storeOf(ctx, ownerId);
    if (store) {
      spots.push({ cart, stage, store });
    }
  }
  return spots;
}

/** Takes what left the bag out of the stores this visitor was in before. */
async function dropRemoved(
  ctx: MutationCtx,
  visitId: string,
  cartIds: string[]
) {
  const inBag = new Set(cartIds);
  const rows = await ctx.db
    .query("store_presence")
    .withIndex("by_visit_id_store_id", (q) => q.eq("visitId", visitId))
    .take(MAX_CART);
  for (const row of rows) {
    const cart = row.cart.filter((id) => inBag.has(id));
    if (cart.length < row.cart.length) {
      // biome-ignore lint/performance/noAwaitInLoops: one transaction, nearly always one store
      await ctx.db.patch(row._id, {
        cart,
        stage: cart.length > 0 ? row.stage : "looking",
      });
    }
  }
}

/** A visitor is still here. Anyone can send this, signed in or not. */
export const beat = mutation({
  args: {
    /** Product ids in their cart, from every store. */
    cart: v.array(v.string()),
    place: placeValidator,
    source: v.string(),
    visitId: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    if (!VISIT_ID.test(args.visitId)) {
      return null;
    }
    await dropRemoved(ctx, args.visitId, args.cart);
    const source = SOURCE.test(args.source) ? args.source : "direct";
    for (const spot of await findSpots(ctx, args.place, args.cart)) {
      // Looking at your own store isn't a visit.
      if (spot.store.ownerId !== ctx.viewer?._id) {
        // biome-ignore lint/performance/noAwaitInLoops: one transaction, nearly always one store
        await markSpot(ctx, args.visitId, spot, source);
      }
    }
    return null;
  },
});

async function myStore(ctx: QueryCtx) {
  const { viewer } = ctx;
  if (!viewer) {
    return null;
  }
  return await ctx.db
    .query("stores")
    .withIndex("by_owner_id", (q) => q.eq("ownerId", viewer._id))
    .first();
}

/** What the made-up demo visitors look at: the demo store's own products. */
async function demoShelf(ctx: QueryCtx, ownerId: string) {
  const products = await ctx.db
    .query("products")
    .withIndex("by_user_id", (q) => q.eq("userId", ownerId))
    .take(50);
  return products.filter((product) => product.status === "active");
}

/** Every product on someone's screen or in their cart, looked up once. */
async function productsOf(
  ctx: QueryCtx,
  rows: { cart: Id<"products">[]; productId?: Id<"products"> }[]
) {
  const ids = new Set(
    rows.flatMap((row) =>
      row.productId ? [...row.cart, row.productId] : row.cart
    )
  );
  const found = await Promise.all([...ids].map((id) => ctx.db.get(id)));
  return new Map(
    found.flatMap((product) =>
      product ? [[product._id as string, product] as const] : []
    )
  );
}

/** Everyone in the signed-in seller's store right now. */
export const here = query({
  args: {
    /** Changes every few seconds, so people who left drop out. */
    tick: v.number(),
  },
  returns: v.union(
    v.null(),
    v.object({
      capped: v.boolean(),
      /** What's in the carts of the people here, in cents. */
      cartMinor: v.number(),
      counts: v.object({
        cart: v.number(),
        checkout: v.number(),
        looking: v.number(),
      }),
      people: v.array(
        v.object({
          id: v.string(),
          product: v.union(
            v.null(),
            v.object({
              category: v.string(),
              id: v.id("products"),
              name: v.string(),
            })
          ),
          since: v.number(),
          stage: stageValidator,
        })
      ),
    })
  ),
  handler: async (ctx) => {
    const store = await myStore(ctx);
    if (!store) {
      return null;
    }
    const now = Date.now();
    const rows =
      ctx.realm === "demo"
        ? demoPeople(now, await demoShelf(ctx, store.ownerId))
        : (
            await ctx.db
              .query("store_presence")
              .withIndex("by_store_id_seen_at", (q) =>
                q.eq("storeId", store._id).gt("seenAt", now - HERE_MS)
              )
              .order("desc")
              .take(MAX_HERE)
          ).map((row) => ({ ...row, id: row._id as string }));

    const products = await productsOf(ctx, rows);
    const counts = { cart: 0, checkout: 0, looking: 0 };
    let cartMinor = 0;
    for (const row of rows) {
      counts[row.stage] += 1;
      for (const id of row.cart) {
        cartMinor += Math.round((products.get(id)?.price ?? 0) * 100);
      }
    }

    const people = [...rows]
      .sort(
        (a, b) => RANK[b.stage] - RANK[a.stage] || a.startedAt - b.startedAt
      )
      .slice(0, MAX_SHOWN)
      .map((row) => {
        const product = products.get(row.productId ?? row.cart[0] ?? "");
        return {
          id: row.id,
          product: product
            ? {
                category: product.category,
                id: product._id,
                name: product.name,
              }
            : null,
          since: row.startedAt,
          stage: row.stage,
        };
      });
    return { capped: rows.length === MAX_HERE, cartMinor, counts, people };
  },
});

/** Today in the signed-in seller's store, from the first visit to the sale. */
export const today = query({
  args: {
    /** Midnight where the seller is. */
    dayStart: v.number(),
  },
  returns: v.union(
    v.null(),
    v.object({
      capped: v.boolean(),
      carts: v.number(),
      checkouts: v.number(),
      orders: v.number(),
      sources: v.array(v.object({ name: v.string(), visits: v.number() })),
      visits: v.number(),
    })
  ),
  handler: async (ctx, args) => {
    const store = await myStore(ctx);
    if (!store) {
      return null;
    }
    const now = Date.now();
    const from = Math.max(args.dayStart, now - KEEP_MS);
    const paid = await ctx.db
      .query("orders")
      .withIndex("by_seller_id_status_paid_at", (q) =>
        q.eq("sellerId", store.ownerId).eq("status", "paid").gte("paidAt", from)
      )
      .take(MAX_ORDERS);
    const orders = paid.length;
    if (ctx.realm === "demo") {
      return { ...demoToday(now, from, orders), capped: false, orders };
    }

    const visits = await ctx.db
      .query("store_visits")
      .withIndex("by_store_id_started_at", (q) =>
        q.eq("storeId", store._id).gte("startedAt", from)
      )
      .order("desc")
      .take(MAX_VISITS);
    const sources = new Map<string, number>();
    for (const visit of visits) {
      sources.set(visit.source, (sources.get(visit.source) ?? 0) + 1);
    }
    return {
      capped: visits.length === MAX_VISITS,
      carts: visits.filter((visit) => visit.cartAt).length,
      checkouts: visits.filter((visit) => visit.checkoutAt).length,
      orders,
      sources: [...sources]
        .map(([name, count]) => ({ name, visits: count }))
        .sort((a, b) => b.visits - a.visits)
        .slice(0, MAX_SOURCES),
      visits: visits.length,
    };
  },
});

/** Deletes what the dashboard no longer shows. Runs from `crons.ts`. */
export const purge = internalMutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const before = Date.now() - KEEP_MS;
    const visits = await ctx.db
      .query("store_visits")
      .withIndex("by_started_at", (q) => q.lt("startedAt", before))
      .take(PURGE_BATCH);
    const gone = await ctx.db
      .query("store_presence")
      .withIndex("by_seen_at", (q) => q.lt("seenAt", before))
      .take(PURGE_BATCH);
    for (const row of [...visits, ...gone]) {
      // biome-ignore lint/performance/noAwaitInLoops: deletes in one transaction
      await ctx.db.delete(row._id);
    }
    if (visits.length === PURGE_BATCH || gone.length === PURGE_BATCH) {
      await ctx.scheduler.runAfter(0, internal.live.purge, {});
    }
    return null;
  },
});
