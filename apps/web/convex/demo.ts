/**
 * Fills the demo realm with a made-up shop, or puts it back as new.
 *
 *   bunx convex run demo:reset
 *
 * Every function here is built with the demo-only builders, so whatever the
 * code does it can only read, write and delete demo rows: live data is out of
 * reach. They are internal, so only someone with deploy access can run them.
 */
import { v } from "convex/values";
import { components, internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import type { ActionCtx } from "./_generated/server";
import { STARTER_FEE_RATE } from "./lib/bachs";
import { buildDemoPlan, coverSvg, DEMO_COUNTS, VIEWER } from "./lib/demo/data";
import type { REALM_TABLES } from "./lib/functions";
import {
  demoInternalAction,
  demoInternalMutation,
  demoInternalQuery,
} from "./lib/functions";
import { DEMO_VIEWER_EMAIL, isDemoEmail } from "./lib/realm";

const VIEWER_NAME = "Maya Chen";
const CLEAR_BATCH = 400;
const ORDER_BATCH = 250;

/** Every table the demo writes to, cleared before a fresh seed. */
interface SavedStore {
  ownerId: string;
  products: Array<{ id: Id<"products">; name: string; price: number }>;
  storeId: Id<"stores">;
}

interface OrderInput {
  buyerId: string;
  items: Array<{ name: string; price: number; productId: Id<"products"> }>;
  paidAt: number;
  sellerId: string;
  storeId: Id<"stores">;
}

const DEMO_TABLES = [
  "purchases",
  "orders",
  "products",
  "product_uploads",
  "stores",
  "feedback",
  "role_invites",
  "profiles",
  "demo_people",
] as const satisfies readonly (typeof REALM_TABLES)[number][];

const demoTable = v.union(...DEMO_TABLES.map((table) => v.literal(table)));

/** The covers saved by an earlier seed, by index. */
export const savedCovers = demoInternalQuery({
  args: {},
  returns: v.array(
    v.object({ index: v.number(), storageId: v.id("_storage") })
  ),
  handler: async (ctx) => {
    const rows = await ctx.db.query("demo_covers").collect();
    return rows.map(({ index, storageId }) => ({ index, storageId }));
  },
});

/** Records a cover the seed has just stored, so later resets reuse it. */
export const saveCover = demoInternalMutation({
  args: { index: v.number(), storageId: v.id("_storage") },
  returns: v.null(),
  handler: async (ctx, args) => {
    await ctx.db.insert("demo_covers", args);
    return null;
  },
});

/** Longer than an action can run, so a crashed reset doesn't block the next. */
const RESET_LOCK_MS = 15 * 60 * 1000;

/** Starts a reset, or refuses while another one is running. */
export const startReset = demoInternalMutation({
  args: {},
  returns: v.id("demo_resets"),
  handler: async (ctx) => {
    const now = Date.now();
    const running = await ctx.db.query("demo_resets").first();
    if (running && now - running.startedAt < RESET_LOCK_MS) {
      throw new Error("Another demo reset is running. Try again when it ends.");
    }
    if (running) {
      await ctx.db.delete(running._id);
    }
    return await ctx.db.insert("demo_resets", { startedAt: now });
  },
});

export const finishReset = demoInternalMutation({
  args: { resetId: v.id("demo_resets") },
  returns: v.null(),
  handler: async (ctx, args) => {
    if (await ctx.db.get(args.resetId)) {
      await ctx.db.delete(args.resetId);
    }
    return null;
  },
});

export const clearBatch = demoInternalMutation({
  args: { table: demoTable },
  returns: v.number(),
  handler: async (ctx, args) => {
    // The fenced db only returns demo rows, so this can't reach live data.
    const rows = await ctx.db.query(args.table).take(CLEAR_BATCH);
    for (const row of rows) {
      // biome-ignore lint/performance/noAwaitInLoops: deletes in one transaction
      await ctx.db.delete(row._id);
    }
    return rows.length;
  },
});

const personValidator = v.object({
  createdAt: v.number(),
  email: v.string(),
  name: v.string(),
  personId: v.string(),
  role: v.union(v.literal("user"), v.literal("staff")),
  userType: v.union(v.literal("buyer"), v.literal("seller"), v.literal("both")),
});

export const insertPeople = demoInternalMutation({
  args: {
    viewerId: v.string(),
    people: v.array(personValidator),
    feedback: v.array(
      v.object({
        createdAt: v.number(),
        message: v.string(),
        subject: v.string(),
        type: v.union(
          v.literal("bug"),
          v.literal("feature"),
          v.literal("improvement"),
          v.literal("other")
        ),
        userId: v.string(),
      })
    ),
    invites: v.array(
      v.object({
        createdAt: v.number(),
        email: v.string(),
        role: v.literal("staff"),
      })
    ),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const [firstName, lastName] = VIEWER_NAME.split(" ");
    await ctx.db.insert("demo_people", {
      createdAt: now - 400 * 24 * 60 * 60 * 1000,
      email: DEMO_VIEWER_EMAIL,
      name: VIEWER_NAME,
      personId: args.viewerId,
    });
    await ctx.db.insert("profiles", {
      createdAt: now - 400 * 24 * 60 * 60 * 1000,
      firstName,
      lastName,
      location: "Lagos, Nigeria",
      offerTypes: ["templates", "courses", "design"],
      onboardingCompleted: true,
      role: "super_admin",
      storeName: "Northwind Studio",
      updatedAt: now,
      userId: args.viewerId,
      userType: "both",
    });
    for (const person of args.people) {
      const [first, ...rest] = person.name.split(" ");
      // biome-ignore lint/performance/noAwaitInLoops: one transaction, a few hundred rows
      await ctx.db.insert("demo_people", {
        createdAt: person.createdAt,
        email: person.email,
        name: person.name,
        personId: person.personId,
      });
      await ctx.db.insert("profiles", {
        createdAt: person.createdAt,
        firstName: first,
        lastName: rest.join(" ") || undefined,
        onboardingCompleted: true,
        role: person.role,
        updatedAt: person.createdAt,
        userId: person.personId,
        userType: person.userType,
      });
    }
    for (const entry of args.feedback) {
      // biome-ignore lint/performance/noAwaitInLoops: a handful of rows
      await ctx.db.insert("feedback", {
        ...entry,
        userId: entry.userId === VIEWER ? args.viewerId : entry.userId,
      });
    }
    for (const invite of args.invites) {
      // biome-ignore lint/performance/noAwaitInLoops: a handful of rows
      await ctx.db.insert("role_invites", {
        ...invite,
        invitedBy: args.viewerId,
      });
    }
  },
});

const productValidator = v.object({
  category: v.string(),
  compareAtPrice: v.optional(v.number()),
  coverStorageId: v.optional(v.id("_storage")),
  createdAt: v.number(),
  description: v.string(),
  name: v.string(),
  price: v.number(),
  sales: v.number(),
  slug: v.string(),
  status: v.union(v.literal("active"), v.literal("draft")),
  tags: v.array(v.string()),
});

export const insertStores = demoInternalMutation({
  args: {
    viewerId: v.string(),
    stores: v.array(
      v.object({
        createdAt: v.number(),
        name: v.string(),
        ownerId: v.string(),
        products: v.array(productValidator),
        slug: v.string(),
      })
    ),
  },
  returns: v.array(
    v.object({
      ownerId: v.string(),
      products: v.array(
        v.object({ id: v.id("products"), name: v.string(), price: v.number() })
      ),
      storeId: v.id("stores"),
    })
  ),
  handler: async (ctx, args): Promise<SavedStore[]> => {
    const saved: SavedStore[] = [];
    for (const store of args.stores) {
      const ownerId = store.ownerId === VIEWER ? args.viewerId : store.ownerId;
      const isViewer = ownerId === args.viewerId;
      // biome-ignore lint/performance/noAwaitInLoops: one transaction, a few dozen stores
      const storeId = await ctx.db.insert("stores", {
        // Pretend payouts are set up, so the demo store can take orders.
        bachsAccountId: `demo_account_${saved.length}`,
        bachsPayoutsReady: true,
        createdAt: store.createdAt,
        description: isViewer
          ? "Templates, courses and design files for people who make things."
          : undefined,
        name: store.name,
        ownerId,
        slug: store.slug,
        status: "active",
        updatedAt: store.createdAt,
      });
      const products: Array<{
        id: Id<"products">;
        name: string;
        price: number;
      }> = [];
      for (const product of store.products) {
        // biome-ignore lint/performance/noAwaitInLoops: ids come back in order
        const id = await ctx.db.insert("products", {
          ...product,
          allowCustomPrice: false,
          files: [],
          updatedAt: product.createdAt,
          userId: ownerId,
        });
        products.push({ id, name: product.name, price: product.price });
      }
      saved.push({ ownerId, products, storeId });
    }
    return saved;
  },
});

export const insertOrders = demoInternalMutation({
  args: {
    orders: v.array(
      v.object({
        buyerId: v.string(),
        items: v.array(
          v.object({
            productId: v.id("products"),
            name: v.string(),
            price: v.number(),
          })
        ),
        paidAt: v.number(),
        sellerId: v.string(),
        storeId: v.id("stores"),
      })
    ),
  },
  handler: async (ctx, args) => {
    for (const order of args.orders) {
      const amountMinor = order.items.reduce(
        (sum, item) => sum + Math.round(item.price * 100),
        0
      );
      // biome-ignore lint/performance/noAwaitInLoops: one transaction per batch
      const orderId = await ctx.db.insert("orders", {
        amountMinor,
        buyerId: order.buyerId,
        createdAt: order.paidAt - 90_000,
        currency: "USD",
        feeRate: STARTER_FEE_RATE,
        items: order.items,
        paidAt: order.paidAt,
        platformFeeMinor: Math.round(amountMinor * STARTER_FEE_RATE),
        sellerId: order.sellerId,
        status: "paid",
        storeId: order.storeId,
        updatedAt: order.paidAt,
      });
      for (const item of order.items) {
        // biome-ignore lint/performance/noAwaitInLoops: one or two items
        await ctx.db.insert("purchases", {
          buyerId: order.buyerId,
          createdAt: order.paidAt,
          orderId,
          productId: item.productId,
        });
      }
    }
  },
});

/** The demo sign-in account. Created through the adapter, never by sign-up. */
async function ensureViewer(
  ctx: Pick<ActionCtx, "runMutation" | "runQuery">
): Promise<string> {
  const existing = (await ctx.runQuery(components.betterAuth.adapter.findOne, {
    model: "user",
    where: [{ field: "email", value: DEMO_VIEWER_EMAIL }],
  })) as { _id: string; email: string } | null;
  if (existing) {
    return existing._id;
  }
  const now = Date.now();
  const created = (await ctx.runMutation(components.betterAuth.adapter.create, {
    input: {
      model: "user",
      data: {
        createdAt: now,
        email: DEMO_VIEWER_EMAIL,
        emailVerified: true,
        name: VIEWER_NAME,
        // Never an admin role: that would open Better Auth's admin tools.
        role: "user",
        updatedAt: now,
      },
    },
  })) as { _id: string; email: string };
  if (!isDemoEmail(created.email)) {
    throw new Error("The demo account must use the demo email domain.");
  }
  return created._id;
}

interface ResetResult {
  customers: number;
  orders: number;
  products: number;
}

async function seedDemo(
  ctx: Pick<ActionCtx, "runMutation" | "runQuery" | "storage">
): Promise<ResetResult> {
  const viewerId = await ensureViewer(ctx);

  for (const table of DEMO_TABLES) {
    let removed = CLEAR_BATCH;
    while (removed === CLEAR_BATCH) {
      // biome-ignore lint/performance/noAwaitInLoops: batches run in order
      removed = await ctx.runMutation(internal.demo.clearBatch, { table });
    }
  }

  const plan = buildDemoPlan(Date.now());
  // Covers are stored once and reused, so resets don't pile up files.
  const saved = await ctx.runQuery(internal.demo.savedCovers, {});
  const covers = new Map(saved.map((row) => [row.index, row.storageId]));
  for (let index = 0; index < DEMO_COUNTS.viewerProducts; index += 1) {
    if (covers.has(index)) {
      continue;
    }
    const blob = new Blob([coverSvg(index)], { type: "image/svg+xml" });
    // biome-ignore lint/performance/noAwaitInLoops: covers keep their order
    const storageId = await ctx.storage.store(blob);
    await ctx.runMutation(internal.demo.saveCover, { index, storageId });
    covers.set(index, storageId);
  }

  await ctx.runMutation(internal.demo.insertPeople, {
    feedback: plan.feedback,
    invites: plan.invites,
    people: plan.people,
    viewerId,
  });

  const stores: SavedStore[] = await ctx.runMutation(
    internal.demo.insertStores,
    {
      stores: plan.stores.map((store) => ({
        ...store,
        products: store.products.map(({ coverIndex, ...product }) => ({
          ...product,
          coverStorageId: covers.get(coverIndex),
        })),
      })),
      viewerId,
    }
  );

  const orders: OrderInput[] = plan.orders.flatMap((order) => {
    const store = stores[order.storeIndex];
    if (!store) {
      return [];
    }
    return {
      buyerId: order.buyerId === VIEWER ? viewerId : order.buyerId,
      items: order.items.flatMap((index) => {
        const product = store.products[index];
        return product
          ? [
              {
                name: product.name,
                price: product.price,
                productId: product.id,
              },
            ]
          : [];
      }),
      paidAt: order.paidAt,
      sellerId: store.ownerId,
      storeId: store.storeId,
    };
  });
  for (let start = 0; start < orders.length; start += ORDER_BATCH) {
    // biome-ignore lint/performance/noAwaitInLoops: batches run one at a time
    await ctx.runMutation(internal.demo.insertOrders, {
      orders: orders.slice(start, start + ORDER_BATCH),
    });
  }

  return {
    customers: DEMO_COUNTS.buyers,
    orders: orders.length,
    products: stores.reduce((sum, store) => sum + store.products.length, 0),
  };
}

/** Clears the demo and seeds it again. Safe to run as often as you like. */
export const reset = demoInternalAction({
  args: {},
  returns: v.object({
    customers: v.number(),
    orders: v.number(),
    products: v.number(),
  }),
  handler: async (ctx): Promise<ResetResult> => {
    const resetId: Id<"demo_resets"> = await ctx.runMutation(
      internal.demo.startReset,
      {}
    );
    try {
      return await seedDemo(ctx);
    } finally {
      await ctx.runMutation(internal.demo.finishReset, { resetId });
    }
  },
});
