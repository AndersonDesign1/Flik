import { afterEach, beforeEach, describe, expect, test } from "bun:test";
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
    checkoutUrl: "https://checkout.test/cs_test",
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
  test("prices come from the database and the fee is 10% + $0.50", async () => {
    const productId = await addProduct(seller, { price: 20 });
    signInAs(buyer);
    const result = await order([productId, productId]);

    expect(result).toMatchObject({
      isFree: false,
      amountMinor: 2000,
      platformFeeMinor: 250,
      currency: "USD",
      destination: "acct_test",
    });
    const saved = await getOrder(result.orderId);
    expect(saved?.status).toBe("pending");
    expect(saved?.storeId).toBe(storeId);
    expect(saved?.items).toHaveLength(1);
  });

  test("the fee drops with the last 30 days of paid sales", async () => {
    const day = 24 * 60 * 60 * 1000;
    const productId = await addProduct(seller, { price: 20 });
    const sold = (amountMinor: number, daysAgo: number, status = "paid") =>
      t.run(async (ctx) => {
        const at = Date.now() - daysAgo * day;
        await ctx.db.insert("orders", {
          buyerId: "someone",
          sellerId: seller._id,
          storeId,
          items: [],
          currency: "USD",
          amountMinor,
          platformFeeMinor: 0,
          feeRate: 0.1,
          status: status as "paid" | "pending",
          createdAt: at,
          updatedAt: at,
          paidAt: status === "paid" ? at : undefined,
        });
      });
    const nextFee = async () => {
      const shopper = await createUser(t);
      signInAs(shopper);
      const { orderId, platformFeeMinor } = await order([productId]);
      const saved = await getOrder(orderId);
      return { platformFeeMinor, rate: saved?.feeRate };
    };

    const shownFor = async (person: typeof seller) => {
      signInAs(person);
      const { USD } = await t.query(api.payments.mySalesForFee, {});
      return USD;
    };

    // Too old, and never paid: neither counts.
    await sold(900_000, 31);
    await sold(900_000, 1, "pending");
    expect(await nextFee()).toEqual({ platformFeeMinor: 250, rate: 0.1 });

    await sold(100_000, 29);
    expect(await nextFee()).toEqual({ platformFeeMinor: 230, rate: 0.09 });

    // Billing counts what checkout counts, for the seller only.
    expect(await shownFor(seller)).toBe(100_000);
    expect(await shownFor(buyer)).toBe(0);

    await sold(400_000, 2);
    expect(await nextFee()).toEqual({ platformFeeMinor: 210, rate: 0.08 });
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

describe("listMyOrders", () => {
  test("lists the buyer's paid orders and skips unpaid ones", async () => {
    const free = await addProduct(seller, { price: 0 });
    const paid = await addProduct(seller);
    await pendingOrderWithCheckout(paid);
    signInAs(buyer);
    await order([free]);

    const orders = await t.query(api.payments.listMyOrders, {});
    expect(orders).toHaveLength(1);
    expect(orders[0]?.items.map((item) => item.productId)).toEqual([free]);
    expect(orders[0]?.storeName).toBe(`${seller.name}'s store`);
  });

  test("shows nothing to someone signed out", async () => {
    signInAs(null);
    expect(await t.query(api.payments.listMyOrders, {})).toEqual([]);
  });
});

describe("myOrderSummary", () => {
  test("counts every paid order and adds up one currency", async () => {
    const first = await addProduct(seller, { price: 0 });
    const second = await addProduct(seller, { price: 0 });
    const paid = await addProduct(seller);
    await pendingOrderWithCheckout(paid);
    signInAs(buyer);
    await order([first]);
    await order([second]);

    const summary = await t.query(api.payments.myOrderSummary, {});
    expect(summary.count).toBe(2);
    expect(summary.spentMinor).toBe(0);
  });

  test("is empty for someone signed out", async () => {
    signInAs(null);
    expect(await t.query(api.payments.myOrderSummary, {})).toEqual({
      count: 0,
    });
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

describe("one open checkout per product", () => {
  const realFetch = globalThis.fetch;
  let sessions: Record<string, Record<string, unknown>>;
  let created: number;

  beforeEach(() => {
    process.env.BACHS_API_KEY = "sk_test_dummy";
    process.env.SITE_URL = "https://flik.test";
    created = 0;
    sessions = {};
    globalThis.fetch = ((input: string | URL | Request, init?: RequestInit) => {
      const url = String(input);
      if (init?.method === "POST" && url.endsWith("/v1/checkout-sessions")) {
        created += 1;
        const id = `cs_new_${created}`;
        return Promise.resolve(
          Response.json({
            checkout_id: id,
            status: "open",
            checkout_url: `https://checkout.test/${id}`,
          })
        );
      }
      const id = decodeURIComponent(url.split("/").pop() ?? "");
      return Promise.resolve(
        Response.json(sessions[id] ?? { checkout_id: id, status: "expired" })
      );
    }) as typeof fetch;
  });

  afterEach(() => {
    globalThis.fetch = realFetch;
  });

  function startCheckout(productIds: Id<"products">[]) {
    return t.action(api.payments.startCheckout, { productIds });
  }

  test("a second tab gets the same open checkout back", async () => {
    const productId = await addProduct(seller);
    signInAs(buyer);
    const first = await startCheckout([productId]);
    sessions.cs_new_1 = {
      checkout_id: "cs_new_1",
      status: "open",
      checkout_url: "https://checkout.test/cs_new_1",
    };

    const second = await startCheckout([productId]);

    expect(second).toEqual(first);
    expect(created).toBe(1);
  });

  test("an open checkout without a URL from Bachs reuses the saved one", async () => {
    const productId = await addProduct(seller);
    signInAs(buyer);
    const first = await startCheckout([productId]);
    sessions.cs_new_1 = { checkout_id: "cs_new_1", status: "open" };

    const second = await startCheckout([productId]);

    expect(second).toEqual(first);
    expect((await getOrder(first.orderId))?.status).toBe("pending");
    expect(created).toBe(1);
  });

  test("an open checkout with other items blocks a new one and links to it", async () => {
    const productId = await addProduct(seller);
    const otherId = await addProduct(seller);
    signInAs(buyer);
    await startCheckout([productId]);
    sessions.cs_new_1 = {
      checkout_id: "cs_new_1",
      status: "open",
      checkout_url: "https://checkout.test/cs_new_1",
    };

    const error = await startCheckout([productId, otherId]).catch((e) => e);

    expect(error.data).toMatchObject({
      code: "CHECKOUT_OPEN",
      checkoutUrl: "https://checkout.test/cs_new_1",
    });
    expect(created).toBe(1);
  });

  test("an expired checkout is cancelled and a new one opens", async () => {
    const productId = await addProduct(seller);
    signInAs(buyer);
    const first = await startCheckout([productId]);

    const second = await startCheckout([productId]);

    expect(second.orderId).not.toBe(first.orderId);
    expect((await getOrder(first.orderId))?.status).toBe("cancelled");
    expect(created).toBe(2);
  });

  test("a checkout paid before its webhook is recorded, not paid again", async () => {
    const productId = await addProduct(seller);
    signInAs(buyer);
    const first = await startCheckout([productId]);
    sessions.cs_new_1 = {
      checkout_id: "cs_new_1",
      status: "completed",
      payment_status: "succeeded",
      amount: "12.00",
      currency: "USD",
      charge: { payment_id: "pay_test" },
    };

    await expect(startCheckout([productId])).rejects.toThrow("already own");
    expect((await getOrder(first.orderId))?.status).toBe("paid");
    expect(created).toBe(1);
  });

  test("a checkout still being created blocks a second one", async () => {
    const productId = await addProduct(seller);
    signInAs(buyer);
    await order([productId]);

    const error = await startCheckout([productId]).catch((e) => e);

    expect(error.data).toMatchObject({ code: "CHECKOUT_IN_PROGRESS" });
  });

  test("a late payment still completes a cancelled order", async () => {
    const productId = await addProduct(seller);
    const orderId = await pendingOrderWithCheckout(productId);
    await t.mutation(internal.payments.markOrderCancelled, { orderId });

    const result = await t.mutation(internal.payments.handleBachsEvent, {
      eventId: "evt_late",
      type: "checkout.completed",
      data: completed(orderId),
    });

    expect(result).toBe("paid");
    expect((await getOrder(orderId))?.status).toBe("paid");
  });
});

describe("createPendingOrder race guard", () => {
  test("a second pending order for the same product is refused", async () => {
    const productId = await addProduct(seller);
    signInAs(buyer);
    await order([productId]);

    await expect(order([productId])).rejects.toThrow("already opening");
  });
});

describe("payout status", () => {
  test("a connected store has no bank until Bachs approves one", async () => {
    signInAs(seller);
    expect(await t.query(api.payments.getMyPayoutStatus, {})).toEqual({
      hasStore: true,
      connected: true,
      bankAdded: false,
    });

    await t.mutation(internal.payments.handleBachsEvent, {
      eventId: "evt_bank",
      type: "payout_destination.approved",
      account: "acct_test",
      data: { is_usable: true },
    });

    expect(await t.query(api.payments.getMyPayoutStatus, {})).toMatchObject({
      bankAdded: true,
    });
  });

  test("an unusable destination doesn't count as a bank", async () => {
    await t.mutation(internal.payments.handleBachsEvent, {
      eventId: "evt_bank",
      type: "payout_destination.approved",
      account: "acct_test",
      data: { is_usable: false },
    });

    signInAs(seller);
    expect(await t.query(api.payments.getMyPayoutStatus, {})).toMatchObject({
      bankAdded: false,
    });
  });
});

describe("deleting a product in an unpaid checkout", () => {
  test("it is archived, so a late payment still delivers the file", async () => {
    const productId = await addProduct(seller);
    const orderId = await pendingOrderWithCheckout(productId);
    signInAs(seller);

    expect(await t.mutation(api.products.deleteProduct, { productId })).toBe(
      "archived"
    );

    await t.mutation(internal.payments.handleBachsEvent, {
      eventId: "evt_after_delete",
      type: "checkout.completed",
      data: completed(orderId),
    });
    signInAs(buyer);
    expect(await t.query(api.payments.listMyLibrary, {})).toHaveLength(1);
  });
});
