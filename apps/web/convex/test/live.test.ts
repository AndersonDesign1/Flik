import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import type { Id } from "../_generated/dataModel";
import { DEMO_VIEWER_EMAIL } from "../lib/realm";
import { HERE_MS } from "../live";
import type { TestBackend, TestUser } from "./harness.utils";
import {
  api,
  createTestBackend,
  createUser,
  internal,
  signInAs,
} from "./harness.utils";

const DAY = 24 * 60 * 60 * 1000;
const ADA = "visitor-ada-0000000001";
const BO = "visitor-bo-00000000002";

let t: TestBackend;
let seller: TestUser;
let other: TestUser;
let storeId: Id<"stores">;
let planner: Id<"products">;
let otherProduct: Id<"products">;

async function openStore(owner: TestUser, slug: string, price: number) {
  const now = Date.now();
  return await t.run(async (ctx) => {
    const store = await ctx.db.insert("stores", {
      createdAt: now,
      name: slug,
      ownerId: owner._id,
      slug,
      status: "active",
      updatedAt: now,
    });
    const product = await ctx.db.insert("products", {
      allowCustomPrice: false,
      category: "Templates",
      createdAt: now,
      description: "A planner.",
      files: [],
      name: `${slug} planner`,
      price,
      slug: `${slug}-planner`,
      status: "active",
      tags: [],
      updatedAt: now,
      userId: owner._id,
    });
    return { product, store };
  });
}

beforeEach(async () => {
  t = createTestBackend();
  seller = await createUser(t, { name: "Sam Seller", userType: "seller" });
  other = await createUser(t, { name: "Olu Other", userType: "seller" });
  ({ product: planner, store: storeId } = await openStore(seller, "sam", 12.5));
  ({ product: otherProduct } = await openStore(other, "olu", 40));
});

afterEach(() => {
  signInAs(null);
});

type Place =
  | { kind: "store"; slug: string }
  | { kind: "product"; slugOrId: string }
  | { kind: "cart" }
  | { kind: "checkout" };

async function visit(
  visitId: string,
  place: Place,
  cart: string[] = [],
  source = "direct"
) {
  signInAs(null);
  await t.mutation(api.live.beat, { cart, place, source, visitId });
}

async function look(as: TestUser | null) {
  signInAs(as);
  const here = await t.query(api.live.here, { tick: 0 });
  const today = await t.query(api.live.today, { dayStart: Date.now() - DAY });
  return { here, today };
}

describe("live visitors", () => {
  test("one visitor moves from looking to cart to checkout", async () => {
    await visit(ADA, { kind: "store", slug: "sam" });
    let seen = await look(seller);
    expect(seen.here?.counts).toEqual({ cart: 0, checkout: 0, looking: 1 });
    expect(seen.here?.people[0]?.product).toBeNull();

    await visit(ADA, { kind: "product", slugOrId: "sam-planner" });
    seen = await look(seller);
    expect(seen.here?.people[0]).toMatchObject({
      product: { name: "sam planner" },
      stage: "looking",
    });

    await visit(ADA, { kind: "product", slugOrId: planner }, [planner]);
    seen = await look(seller);
    expect(seen.here?.counts).toEqual({ cart: 1, checkout: 0, looking: 0 });
    expect(seen.here?.cartMinor).toBe(1250);

    await visit(ADA, { kind: "checkout" }, [planner]);
    seen = await look(seller);
    expect(seen.here?.counts).toEqual({ cart: 0, checkout: 1, looking: 0 });
    expect(seen.today).toMatchObject({ carts: 1, checkouts: 1, visits: 1 });
  });

  test("going back to the store doesn't undo how far a visit got", async () => {
    await visit(ADA, { kind: "checkout" }, [planner]);
    await visit(ADA, { kind: "store", slug: "sam" });
    await visit(ADA, { kind: "cart" }, [planner]);
    const { here, today } = await look(seller);
    expect(here?.counts).toEqual({ cart: 1, checkout: 0, looking: 0 });
    expect(today).toMatchObject({ carts: 1, checkouts: 1, visits: 1 });
  });

  test("a cart with two stores counts in each, with its own products", async () => {
    await visit(ADA, { kind: "cart" }, [planner, otherProduct]);
    expect((await look(seller)).here?.cartMinor).toBe(1250);
    expect((await look(other)).here?.cartMinor).toBe(4000);
  });

  test("taking the last thing out of the bag empties it for that store", async () => {
    await visit(ADA, { kind: "cart" }, [planner, otherProduct]);
    await visit(ADA, { kind: "cart" }, [otherProduct]);
    const mine = await look(seller);
    expect(mine.here?.cartMinor).toBe(0);
    expect(mine.here?.counts).toEqual({ cart: 0, checkout: 0, looking: 1 });
    // It did reach the bag today, and the other store keeps its product.
    expect(mine.today?.carts).toBe(1);
    expect((await look(other)).here?.cartMinor).toBe(4000);
  });

  test("a bag from two stores can't be paid, so it isn't at the checkout", async () => {
    await visit(ADA, { kind: "checkout" }, [planner, otherProduct]);
    for (const owner of [seller, other]) {
      // biome-ignore lint/performance/noAwaitInLoops: signs in as each in turn
      const { here, today } = await look(owner);
      expect(here?.counts).toEqual({ cart: 1, checkout: 0, looking: 0 });
      expect(today).toMatchObject({ carts: 1, checkouts: 0 });
    }
    await visit(ADA, { kind: "checkout" }, [planner]);
    expect((await look(seller)).today?.checkouts).toBe(1);
    expect((await look(other)).today?.checkouts).toBe(0);
  });

  test("someone who went quiet is gone, but their visit still counts", async () => {
    await visit(ADA, { kind: "store", slug: "sam" });
    await visit(BO, { kind: "store", slug: "sam" });
    await t.run(async (ctx) => {
      const row = await ctx.db
        .query("store_presence")
        .withIndex("by_visit_id_store_id", (q) =>
          q.eq("visitId", ADA).eq("storeId", storeId)
        )
        .first();
      if (row) {
        await ctx.db.patch(row._id, { seenAt: Date.now() - HERE_MS - 1 });
      }
    });
    const { here, today } = await look(seller);
    expect(here?.people).toHaveLength(1);
    expect(today?.visits).toBe(2);
  });

  test("bought comes from paid orders, never from the browser", async () => {
    await visit(ADA, { kind: "checkout" }, [planner]);
    expect((await look(seller)).today?.orders).toBe(0);
    await t.run(async (ctx) => {
      for (const status of ["paid", "pending"] as const) {
        // biome-ignore lint/performance/noAwaitInLoops: two rows
        await ctx.db.insert("orders", {
          amountMinor: 1250,
          buyerId: other._id,
          createdAt: Date.now(),
          currency: "USD",
          feeRate: 0.07,
          items: [{ name: "sam planner", price: 12.5, productId: planner }],
          paidAt: status === "paid" ? Date.now() : undefined,
          platformFeeMinor: 88,
          sellerId: seller._id,
          status,
          storeId,
          updatedAt: Date.now(),
        });
      }
    });
    expect((await look(seller)).today?.orders).toBe(1);
  });

  test("where people came from is counted, and nonsense is dropped", async () => {
    await visit(ADA, { kind: "store", slug: "sam" }, [], "news.example");
    await visit(BO, { kind: "store", slug: "sam" }, [], "<b>hi</b>");
    const { today } = await look(seller);
    expect(today?.sources).toContainEqual({ name: "news.example", visits: 1 });
    expect(today?.sources).toContainEqual({ name: "direct", visits: 1 });
  });
});

describe("who can see and send", () => {
  test("a seller only sees their own store, and nobody else sees any", async () => {
    await visit(ADA, { kind: "store", slug: "sam" });
    expect((await look(other)).here?.people).toHaveLength(0);
    expect((await look(other)).today?.visits).toBe(0);
    const buyer = await createUser(t);
    expect(await look(buyer)).toEqual({ here: null, today: null });
    expect(await look(null)).toEqual({ here: null, today: null });
  });

  test("a seller in their own store isn't a visitor", async () => {
    signInAs(seller);
    await t.mutation(api.live.beat, {
      cart: [],
      place: { kind: "store", slug: "sam" },
      source: "direct",
      visitId: ADA,
    });
    expect((await look(seller)).today?.visits).toBe(0);
  });

  test("made-up ids, stores and drafts are ignored", async () => {
    await t.run((ctx) => ctx.db.patch(planner, { status: "draft" }));
    await visit("short", { kind: "store", slug: "sam" });
    await visit(ADA, { kind: "store", slug: "nowhere" });
    await visit(ADA, { kind: "product", slugOrId: "sam-planner" });
    await visit(ADA, { kind: "cart" }, [planner, "not-an-id"]);
    const { here, today } = await look(seller);
    expect(here?.people).toHaveLength(0);
    expect(today?.visits).toBe(0);
  });
});

test("one store only takes so many new visitors at once", async () => {
  const many = 400;
  for (let n = 0; n < many; n += 1) {
    // biome-ignore lint/performance/noAwaitInLoops: they come one by one
    await visit(`flood-visitor-${String(n).padStart(6, "0")}`, {
      kind: "store",
      slug: "sam",
    });
  }
  // The bucket holds 300, and refills by two a second while this runs.
  const flooded = (await look(seller)).today?.visits ?? 0;
  expect(flooded).toBeGreaterThanOrEqual(300);
  expect(flooded).toBeLessThan(many);

  // Someone already inside still counts, and so do other stores.
  await visit("flood-visitor-000000", { kind: "cart" }, [planner]);
  expect((await look(seller)).today?.carts).toBe(1);
  await visit(BO, { kind: "store", slug: "olu" });
  expect((await look(other)).today?.visits).toBe(1);
});

test("the daily clean-up forgets old visits and keeps today's", async () => {
  await visit(ADA, { kind: "store", slug: "sam" });
  await visit(BO, { kind: "store", slug: "sam" });
  await t.run(async (ctx) => {
    const old = Date.now() - 3 * DAY;
    for (const row of await ctx.db.query("store_visits").collect()) {
      if (row.visitId === ADA) {
        // biome-ignore lint/performance/noAwaitInLoops: one row
        await ctx.db.patch(row._id, { startedAt: old });
      }
    }
    for (const row of await ctx.db.query("store_presence").collect()) {
      if (row.visitId === ADA) {
        // biome-ignore lint/performance/noAwaitInLoops: one row
        await ctx.db.patch(row._id, { seenAt: old });
      }
    }
  });
  signInAs(null);
  await t.mutation(internal.live.purge, {});
  const left = await t.run(async (ctx) => [
    ...(await ctx.db.query("store_visits").collect()),
    ...(await ctx.db.query("store_presence").collect()),
  ]);
  expect(left.map((row) => row.visitId)).toEqual([BO, BO]);
});

test("the demo store has made-up visitors looking at its own products", async () => {
  await t.action(internal.demo.reset, {});
  const store = await t.run((ctx) =>
    ctx.db
      .query("stores")
      .filter((q) => q.eq(q.field("name"), "Northwind Studio"))
      .first()
  );
  const { here, today } = await look({
    _id: store?.ownerId ?? "",
    email: DEMO_VIEWER_EMAIL,
    emailVerified: true,
    name: "Maya Chen",
  });
  expect(here?.people.length).toBeGreaterThan(5);
  expect(here?.people.every((person) => person.product !== null)).toBe(true);
  expect(today?.visits).toBeGreaterThan(today?.orders ?? 0);
  expect((await look(seller)).here?.people).toHaveLength(0);
});
