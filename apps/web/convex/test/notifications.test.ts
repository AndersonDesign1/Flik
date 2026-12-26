import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import type { Id } from "../_generated/dataModel";
import type { TestBackend, TestUser } from "./harness.utils";
import { api, createTestBackend, createUser, signInAs } from "./harness.utils";

let t: TestBackend;
let seller: TestUser;
let buyer: TestUser;
let storeId: Id<"stores">;
let productId: Id<"products">;

beforeEach(async () => {
  t = createTestBackend();
  seller = await createUser(t, { userType: "seller", name: "Sam Seller" });
  buyer = await createUser(t, { name: "Ada Buyer" });
  const now = Date.now();
  ({ storeId, productId } = await t.run(async (ctx) => {
    const store = await ctx.db.insert("stores", {
      name: "Sam's store",
      slug: "sams-store",
      ownerId: seller._id,
      status: "active",
      createdAt: now,
      updatedAt: now,
    });
    const product = await ctx.db.insert("products", {
      userId: seller._id,
      name: "Notion Planner",
      description: "A planner.",
      category: "Templates",
      tags: [],
      price: 12,
      allowCustomPrice: false,
      status: "active",
      files: [],
      createdAt: now,
      updatedAt: now,
    });
    return { storeId: store, productId: product };
  }));
});

afterEach(() => {
  signInAs(null);
});

async function addOrder(status: "paid" | "pending", paidAt: number) {
  await t.run(async (ctx) => {
    await ctx.db.insert("orders", {
      buyerId: buyer._id,
      sellerId: seller._id,
      storeId,
      items: [{ productId, name: "Notion Planner", price: 12 }],
      currency: "USD",
      amountMinor: 1200,
      platformFeeMinor: 84,
      feeRate: 0.07,
      status,
      createdAt: paidAt,
      updatedAt: paidAt,
      paidAt: status === "paid" ? paidAt : undefined,
    });
  });
}

describe("notifications", () => {
  test("a seller sees each paid sale, with who bought it", async () => {
    await addOrder("paid", 1000);
    await addOrder("pending", 2000);
    signInAs(seller);
    const feed = await t.query(api.notifications.listMine, {});
    expect(feed.items).toHaveLength(1);
    expect(feed.items[0]).toMatchObject({
      kind: "sale",
      party: "Ada Buyer",
      product: "Notion Planner",
      amountMinor: 1200,
    });
    expect(feed.seenAt).toBe(0);
  });

  test("each sale keeps its own currency", async () => {
    await addOrder("paid", 1000);
    await addOrder("paid", 2000);
    await t.run(async (ctx) => {
      const newest = (await ctx.db.query("orders").collect()).find(
        (order) => order.paidAt === 2000
      );
      if (!newest) {
        throw new Error("order missing");
      }
      await ctx.db.patch(newest._id, {
        amountMinor: 1_500_000,
        currency: "NGN",
      });
    });
    signInAs(seller);
    const feed = await t.query(api.notifications.listMine, {});
    expect(feed.items.map((item) => [item.currency, item.amountMinor])).toEqual(
      [
        ["NGN", 1_500_000],
        ["USD", 1200],
      ]
    );
  });

  test("the page can ask for older ones, and says when there are more", async () => {
    for (let at = 1; at <= 25; at += 1) {
      // biome-ignore lint/performance/noAwaitInLoops: orders keep their order
      await addOrder("paid", at * 1000);
    }
    signInAs(seller);
    const bell = await t.query(api.notifications.listMine, {});
    expect(bell.items).toHaveLength(20);
    expect(bell.more).toBe(true);
    expect(bell.items[0]?.category).toBe("Templates");
    const page = await t.query(api.notifications.listMine, { limit: 60 });
    expect(page.items).toHaveLength(25);
    expect(page.more).toBe(false);
  });

  test("a buyer sees their purchase with the store's name", async () => {
    await addOrder("paid", 1000);
    signInAs(buyer);
    const feed = await t.query(api.notifications.listMine, {});
    expect(feed.items).toHaveLength(1);
    expect(feed.items[0]).toMatchObject({
      kind: "purchase",
      party: "Sam's store",
      href: "/buy/library",
    });
  });

  test("marking all as seen moves the seen time forward", async () => {
    await addOrder("paid", 1000);
    signInAs(seller);
    await t.mutation(api.notifications.markAllSeen, {});
    const feed = await t.query(api.notifications.listMine, {});
    expect(feed.seenAt).toBeGreaterThan(1000);
  });

  test("a buyer with no profile yet can mark all as seen", async () => {
    const newBuyer = await createUser(t, { profile: false });
    signInAs(newBuyer);
    await t.mutation(api.notifications.markAllSeen, {});
    const feed = await t.query(api.notifications.listMine, {});
    expect(feed.seenAt).toBeGreaterThan(0);
  });

  test("signed out gets an empty feed", async () => {
    signInAs(null);
    const feed = await t.query(api.notifications.listMine, {});
    expect(feed).toEqual({ items: [], seenAt: 0 });
  });
});
