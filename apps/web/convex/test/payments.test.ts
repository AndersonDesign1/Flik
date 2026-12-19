import { beforeEach, describe, expect, test } from "bun:test";
import type { Id } from "../_generated/dataModel";
import type { TestBackend, TestUser } from "./harness.utils";
import {
  api,
  createTestBackend,
  createUser,
  internal,
  signInAs,
} from "./harness.utils";

let t: TestBackend;
let seller: TestUser;
let buyer: TestUser;
let storeId: Id<"stores">;

async function addStore(
  owner: TestUser,
  options: { connected?: boolean; status?: "draft" | "active" } = {}
) {
  const now = Date.now();
  return await t.run(async (ctx) =>
    ctx.db.insert("stores", {
      name: `${owner.name}'s store`,
      slug: `store-${owner._id}`,
      ownerId: owner._id,
      status: options.status ?? "active",
      bachsAccountId: (options.connected ?? true) ? "acct_test" : undefined,
      createdAt: now,
      updatedAt: now,
    })
  );
}

async function addProduct(
  owner: TestUser,
  options: { price?: number; status?: "draft" | "active" } = {}
) {
  const now = Date.now();
  return await t.run(async (ctx) => {
    const storageId = await ctx.storage.store(new Blob(["the file"]));
    return await ctx.db.insert("products", {
      userId: owner._id,
      name: "Notion Planner",
      description: "A planner.",
      category: "Templates",
      tags: [],
      price: options.price ?? 12,
      allowCustomPrice: false,
      status: options.status ?? "active",
      files: [{ storageId, fileName: "planner.pdf", fileSize: 8 }],
      createdAt: now,
      updatedAt: now,
    });
  });
}

function order(productIds: Id<"products">[]) {
  return t.mutation(internal.payments.createPendingOrder, { productIds });
}

function getOrder(orderId: Id<"orders">) {
  return t.run(async (ctx) => ctx.db.get(orderId));
}

function completed(
  orderId: Id<"orders">,
  overrides: Record<string, unknown> = {}
) {
  return {
    checkout_id: "cs_test",
    payment_status: "paid",
    amount: "12.00",
    currency: "USD",
    charge: { id: "ch_test" },
    metadata: { order_id: orderId },
    ...overrides,
  };
}

async function pendingOrderWithCheckout(productId: Id<"products">) {
  signInAs(buyer);
  const { orderId } = await order([productId]);
  await t.mutation(internal.payments.attachCheckout, {
    orderId,
    checkoutId: "cs_test",
  });
  return orderId;
}

beforeEach(async () => {
  t = createTestBackend();
  seller = await createUser(t, { userType: "seller" });
  buyer = await createUser(t);
  storeId = await addStore(seller);
});

describe("createPendingOrder", () => {
  test("prices come from the database and the fee is 7%", async () => {
    const productId = await addProduct(seller, { price: 20 });
    signInAs(buyer);
    const result = await order([productId, productId]);

    expect(result).toMatchObject({
      isFree: false,
      amountMinor: 2000,
      platformFeeMinor: 140,
      currency: "USD",
      destination: "acct_test",
    });
    const saved = await getOrder(result.orderId);
    expect(saved?.status).toBe("pending");
    expect(saved?.storeId).toBe(storeId);
    expect(saved?.items).toHaveLength(1);
  });

  test("a signed-out visitor can't start an order", async () => {
    const productId = await addProduct(seller);
    signInAs(null);
    await expect(order([productId])).rejects.toThrow();
  });

  test("refuses products from more than one store", async () => {
    const other = await createUser(t, { userType: "seller" });
    await addStore(other);
    const first = await addProduct(seller);
    const second = await addProduct(other);
    signInAs(buyer);
    await expect(order([first, second])).rejects.toThrow("one store at a time");
  });

  test("refuses the seller's own products", async () => {
    const productId = await addProduct(seller);
    signInAs(seller);
    await expect(order([productId])).rejects.toThrow("your own products");
  });

  test("refuses products that aren't for sale", async () => {
    const productId = await addProduct(seller, { status: "draft" });
    signInAs(buyer);
    await expect(order([productId])).rejects.toThrow("no longer for sale");
  });

  test("refuses paid orders when the store has no payout account", async () => {
    const other = await createUser(t, { userType: "seller" });
    await addStore(other, { connected: false });
    const productId = await addProduct(other);
    signInAs(buyer);
    await expect(order([productId])).rejects.toThrow("set up payouts");
  });

  test("free products go straight to the library, even without payouts", async () => {
    const other = await createUser(t, { userType: "seller" });
    await addStore(other, { connected: false });
    const productId = await addProduct(other, { price: 0 });
    signInAs(buyer);
    const result = await order([productId]);

    expect(result.isFree).toBe(true);
    expect((await getOrder(result.orderId))?.status).toBe("paid");
    const library = await t.query(api.payments.listMyLibrary, {});
    expect(library.map((entry) => entry.productId)).toEqual([productId]);
  });

  test("refuses products the buyer already owns", async () => {
    const productId = await addProduct(seller, { price: 0 });
    signInAs(buyer);
    await order([productId]);
    await expect(order([productId])).rejects.toThrow("already own");
  });
});

describe("handleBachsEvent", () => {
  test("a paid checkout marks the order paid and grants the products", async () => {
    const productId = await addProduct(seller);
    const orderId = await pendingOrderWithCheckout(productId);

    const result = await t.mutation(internal.payments.handleBachsEvent, {
      eventId: "evt_1",
      type: "checkout.completed",
      data: completed(orderId),
    });

    expect(result).toBe("paid");
    const saved = await getOrder(orderId);
    expect(saved?.status).toBe("paid");
    expect(saved?.bachsChargeId).toBe("ch_test");
    const product = await t.run(async (ctx) => ctx.db.get(productId));
    expect(product?.sales).toBe(1);
    signInAs(buyer);
    expect(await t.query(api.payments.listMyLibrary, {})).toHaveLength(1);
  });

  test("a repeated event is ignored", async () => {
    const productId = await addProduct(seller);
    const orderId = await pendingOrderWithCheckout(productId);
    const event = {
      eventId: "evt_1",
      type: "checkout.completed",
      data: completed(orderId),
    };

    await t.mutation(internal.payments.handleBachsEvent, event);
    expect(await t.mutation(internal.payments.handleBachsEvent, event)).toBe(
      "duplicate"
    );
    const product = await t.run(async (ctx) => ctx.db.get(productId));
    expect(product?.sales).toBe(1);
  });

  test("a second event for the same checkout doesn't grant twice", async () => {
    const productId = await addProduct(seller);
    const orderId = await pendingOrderWithCheckout(productId);
    for (const eventId of ["evt_1", "evt_2"]) {
      // biome-ignore lint/performance/noAwaitInLoops: events arrive in order
      await t.mutation(internal.payments.handleBachsEvent, {
        eventId,
        type: "checkout.completed",
        data: completed(orderId),
      });
    }
    const purchases = await t.run(async (ctx) =>
      ctx.db.query("purchases").collect()
    );
    expect(purchases).toHaveLength(1);
  });

  test("an amount that doesn't match leaves the order unpaid", async () => {
    const productId = await addProduct(seller);
    const orderId = await pendingOrderWithCheckout(productId);

    const result = await t.mutation(internal.payments.handleBachsEvent, {
      eventId: "evt_1",
      type: "checkout.completed",
      data: completed(orderId, { amount: "1.00" }),
    });

    expect(result).toBe("mismatch");
    expect((await getOrder(orderId))?.status).toBe("pending");
  });

  test("an unpaid checkout changes nothing", async () => {
    const productId = await addProduct(seller);
    const orderId = await pendingOrderWithCheckout(productId);

    const result = await t.mutation(internal.payments.handleBachsEvent, {
      eventId: "evt_1",
      type: "checkout.completed",
      data: completed(orderId, { payment_status: "unpaid" }),
    });

    expect(result).toBe("not_paid");
    expect((await getOrder(orderId))?.status).toBe("pending");
  });

  test("an unknown checkout is reported, not thrown", async () => {
    const result = await t.mutation(internal.payments.handleBachsEvent, {
      eventId: "evt_1",
      type: "checkout.completed",
      data: completed("not-an-id" as Id<"orders">, {
        checkout_id: "cs_unknown",
      }),
    });
    expect(result).toBe("not_found");
  });
});

describe("getMyDownloadUrl", () => {
  test("buyers get a link only after paying", async () => {
    const productId = await addProduct(seller);
    const orderId = await pendingOrderWithCheckout(productId);
    const args = { productId, fileIndex: 0 };

    expect(await t.query(api.payments.getMyDownloadUrl, args)).toBeNull();
    await t.mutation(internal.payments.handleBachsEvent, {
      eventId: "evt_1",
      type: "checkout.completed",
      data: completed(orderId),
    });
    expect(await t.query(api.payments.getMyDownloadUrl, args)).toBeString();
  });

  test("the seller can download their own file", async () => {
    const productId = await addProduct(seller);
    signInAs(seller);
    expect(
      await t.query(api.payments.getMyDownloadUrl, { productId, fileIndex: 0 })
    ).toBeString();
  });

  test("other people and signed-out visitors get nothing", async () => {
    const productId = await addProduct(seller);
    const args = { productId, fileIndex: 0 };
    signInAs(await createUser(t));
    expect(await t.query(api.payments.getMyDownloadUrl, args)).toBeNull();
    signInAs(null);
    expect(await t.query(api.payments.getMyDownloadUrl, args)).toBeNull();
  });
});

describe("getMyOrder", () => {
  test("only the buyer can read their order", async () => {
    const productId = await addProduct(seller);
    const orderId = await pendingOrderWithCheckout(productId);

    expect((await t.query(api.payments.getMyOrder, { orderId }))?.status).toBe(
      "pending"
    );
    signInAs(await createUser(t));
    expect(await t.query(api.payments.getMyOrder, { orderId })).toBeNull();
  });
});

describe("stale carts", () => {
  test("an id that isn't a product gets a clear message", async () => {
    signInAs(buyer);
    await expect(
      t.mutation(internal.payments.createPendingOrder, {
        productIds: ["demo-product-1"],
      })
    ).rejects.toThrow("no longer for sale");
  });
});

describe("connected stores", () => {
  test("the seller can still load their store after adding payouts", async () => {
    signInAs(seller);
    const store = await t.query(api.stores.getMyStore, {});
    expect(store?._id).toBe(storeId);
    expect(store?.bachsAccountId).toBe("acct_test");
  });
});
