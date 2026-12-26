import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import type { Id } from "../_generated/dataModel";
import type { Prices } from "../lib/prices";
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
  options: {
    name?: string;
    price?: number;
    priceNgn?: number;
    prices?: Prices;
    status?: "draft" | "active";
  } = {}
) {
  const now = Date.now();
  return await t.run(async (ctx) => {
    const storageId = await ctx.storage.store(new Blob(["the file"]));
    return await ctx.db.insert("products", {
      userId: owner._id,
      name: options.name ?? "Notion Planner",
      description: "A planner.",
      category: "Templates",
      tags: [],
      price: options.price ?? 12,
      priceNgn: options.priceNgn,
      prices: options.prices,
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
      return await t.query(api.payments.mySalesForFee, {});
    };

    // Too old, and never paid: neither counts.
    await sold(900_000, 31);
    await sold(900_000, 1, "pending");
    expect(await nextFee()).toEqual({ platformFeeMinor: 250, rate: 0.1 });

    await sold(100_000, 29);
    expect(await nextFee()).toEqual({ platformFeeMinor: 230, rate: 0.09 });

    // Billing counts what checkout counts, for the seller only.
    expect(await shownFor(seller)).toEqual({ NGN: 0, USD: 100_000 });
    expect(await shownFor(buyer)).toEqual({ NGN: 0, USD: 0 });

    await sold(400_000, 2);
    expect(await nextFee()).toEqual({ platformFeeMinor: 210, rate: 0.08 });
  });

  test("a bag Bachs can't charge in one payment is refused", async () => {
    const small = await addProduct(seller, { price: 0.5 });
    const first = await addProduct(seller, { price: 600 });
    const second = await addProduct(seller, { price: 600 });
    signInAs(buyer);
    await expect(order([small])).rejects.toThrow("less than $1");
    await expect(order([first, second])).rejects.toThrow("more than $1,000");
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

test("sales in every currency but naira move the same fee", async () => {
  const productId = await addProduct(seller, { prices: { KES: 1000 } });
  const sold = (currency: string, amountMinor: number) =>
    t.run(async (ctx) => {
      const at = Date.now() - 1000;
      await ctx.db.insert("orders", {
        amountMinor,
        buyerId: "someone",
        createdAt: at,
        currency,
        feeRate: 0.1,
        items: [],
        paidAt: at,
        platformFeeMinor: 0,
        sellerId: seller._id,
        status: "paid",
        storeId,
        updatedAt: at,
      });
    });
  // $600 in dollars, and about $600 in shillings.
  await sold("USD", 60_000);
  await sold("KES", 7_800_000);
  await sold("NGN", 50_000_000);

  signInAs(buyer);
  const { orderId } = await t.mutation(internal.payments.createPendingOrder, {
    currency: "KES",
    productIds: [productId],
  });
  expect((await getOrder(orderId))?.feeRate).toBe(0.065);
  signInAs(seller);
  expect(await t.query(api.payments.mySalesForFee, {})).toEqual({
    NGN: 50_000_000,
    USD: 120_000,
  });
});

describe("naira orders", () => {
  const orderIn = (currency: "USD" | "NGN", productIds: Id<"products">[]) =>
    t.mutation(internal.payments.createPendingOrder, { currency, productIds });

  test("use the naira price, and the fee is 5% + ₦100", async () => {
    const first = await addProduct(seller, { priceNgn: 10_000 });
    const second = await addProduct(seller, { price: 3, priceNgn: 4500.5 });
    const free = await addProduct(seller, { price: 0 });
    signInAs(buyer);
    const result = await orderIn("NGN", [first, second, free]);

    expect(result).toMatchObject({
      amountMinor: 1_450_050,
      currency: "NGN",
      platformFeeMinor: 82_503,
    });
    const saved = await getOrder(result.orderId);
    expect(saved).toMatchObject({ currency: "NGN", feeRate: 0.05 });
    expect(saved?.items.map((item) => item.price)).toEqual([10_000, 4500.5, 0]);
  });

  test("the ₦100 is waived under ₦2,500", async () => {
    const productId = await addProduct(seller, { priceNgn: 2499 });
    signInAs(buyer);
    expect((await orderIn("NGN", [productId])).platformFeeMinor).toBe(12_495);
  });

  test("a product with no naira price is refused by name", async () => {
    const priced = await addProduct(seller, { priceNgn: 5000 });
    const dollarsOnly = await addProduct(seller, { name: "Icon Pack" });
    signInAs(buyer);
    await expect(orderIn("NGN", [priced, dollarsOnly])).rejects.toThrow(
      "Icon Pack has no price in naira"
    );
    expect((await orderIn("USD", [priced, dollarsOnly])).currency).toBe("USD");
  });

  test("the browser can't send a price or another currency", async () => {
    const productId = await addProduct(seller, { priceNgn: 5000 });
    signInAs(buyer);
    const start = (extra: object) =>
      t.action(api.payments.startCheckout, {
        productIds: [productId],
        ...extra,
      });
    await expect(start({ priceNgn: 1 })).rejects.toThrow();
    await expect(start({ currency: "GHS" })).rejects.toThrow();
    expect(
      await t.run(async (ctx) => ctx.db.query("orders").collect())
    ).toEqual([]);
  });

  test("a free order isn't a naira order", async () => {
    const productId = await addProduct(seller, { price: 0 });
    signInAs(buyer);
    const result = await orderIn("NGN", [productId]);
    expect(result).toMatchObject({ currency: "USD", isFree: true });
  });

  test("the fee level counts sales in the order's currency only", async () => {
    const productId = await addProduct(seller, { price: 20, priceNgn: 10_000 });
    const sold = (currency: string, amountMinor: number) =>
      t.run(async (ctx) => {
        const at = Date.now() - 1000;
        await ctx.db.insert("orders", {
          buyerId: "someone",
          sellerId: seller._id,
          storeId,
          items: [],
          currency,
          amountMinor,
          platformFeeMinor: 0,
          feeRate: 0,
          status: "paid",
          createdAt: at,
          updatedAt: at,
          paidAt: at,
        });
      });
    const rateIn = async (currency: "USD" | "NGN") => {
      signInAs(await createUser(t));
      const { orderId } = await orderIn(currency, [productId]);
      return (await getOrder(orderId))?.feeRate;
    };

    // ₦1,000,000: the second naira level, and past the top one in cents.
    await sold("NGN", 100_000_000);
    expect(await rateIn("NGN")).toBe(0.04);
    expect(await rateIn("USD")).toBe(0.1);

    await sold("USD", 500_000);
    expect(await rateIn("USD")).toBe(0.08);
    expect(await rateIn("NGN")).toBe(0.04);

    await sold("NGN", 400_000_000);
    expect(await rateIn("NGN")).toBe(0.035);
  });

  test("only a naira payment of the same amount pays one", async () => {
    const productId = await addProduct(seller, { priceNgn: 5000 });
    signInAs(buyer);
    const { orderId } = await orderIn("NGN", [productId]);
    await t.mutation(internal.payments.attachCheckout, {
      orderId,
      checkoutId: "cs_test",
      checkoutUrl: "https://checkout.test/cs_test",
    });
    const pay = (eventId: string, currency: string) =>
      t.mutation(internal.payments.handleBachsEvent, {
        eventId,
        type: "checkout.completed",
        data: completed(orderId, { amount: "5000.00", currency }),
      });

    expect(await pay("evt_usd", "USD")).toBe("mismatch");
    expect((await getOrder(orderId))?.status).toBe("pending");
    expect(await pay("evt_ngn", "NGN")).toBe("paid");
    expect(await t.query(api.payments.listMyOrders, {})).toMatchObject([
      { amount: 5000, currency: "NGN" },
    ]);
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

  test("a free order doesn't hide what was spent in naira", async () => {
    const free = await addProduct(seller, { price: 0 });
    signInAs(buyer);
    await order([free]);
    await t.run(async (ctx) => {
      const claimed = await ctx.db.query("orders").first();
      if (!claimed) {
        throw new Error("The free order is missing");
      }
      const { _creationTime, _id, ...fields } = claimed;
      await ctx.db.insert("orders", {
        ...fields,
        amountMinor: 1_500_000,
        currency: "NGN",
      });
    });
    expect(await t.query(api.payments.myOrderSummary, {})).toEqual({
      count: 2,
      currency: "NGN",
      spentMinor: 1_500_000,
    });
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
  /** What was sent to Bachs, newest last. */
  let sent: Record<string, unknown>[];
  let nairaAsked: number;
  let nairaFails: boolean;

  beforeEach(() => {
    process.env.BACHS_API_KEY = "sk_test_dummy";
    process.env.SITE_URL = "https://flik.test";
    created = 0;
    sent = [];
    nairaAsked = 0;
    nairaFails = false;
    sessions = {};
    globalThis.fetch = ((input: string | URL | Request, init?: RequestInit) => {
      const url = String(input);
      if (init?.method === "POST" && url.endsWith("/v1/checkout-sessions")) {
        created += 1;
        sent.push(JSON.parse(String(init.body)));
        const id = `cs_new_${created}`;
        return Promise.resolve(
          Response.json({
            checkout_id: id,
            status: "open",
            checkout_url: `https://checkout.test/${id}`,
          })
        );
      }
      if (url.endsWith("/v1/accounts/acct_test")) {
        nairaAsked += 1;
        return Promise.resolve(
          Response.json({}, { status: nairaFails ? 503 : 200 })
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

  test("each currency can only be paid its own way", async () => {
    const productId = await addProduct(seller, { priceNgn: 15_000 });
    signInAs(buyer);
    await t.action(api.payments.startCheckout, {
      currency: "NGN",
      productIds: [productId],
    });
    expect(sent[0]).toMatchObject({
      payment_method_types: ["NGN_CARD", "NGN_BANK_TRANSFER", "NGN_OPAY"],
      platform_fee: "850.00",
      pricing: { amount: "15000.00", currency: "NGN" },
    });
    expect(sent[0]).not.toHaveProperty("payment_method_options");

    signInAs(await createUser(t));
    await startCheckout([productId]);
    expect(sent[1]).toMatchObject({
      payment_method_options: { USD_CARD: { currencies: ["USD"] } },
      pricing: { amount: "12.00", currency: "USD" },
    });
    expect(sent[1]).not.toHaveProperty("payment_method_types");
  });

  test("other currencies go through mobile money or a card in their own", async () => {
    const productId = await addProduct(seller, {
      prices: { GBP: 9, KES: 1250 },
    });
    const pay = async (currency: "GBP" | "KES" | "UGX") => {
      signInAs(await createUser(t));
      await t.action(api.payments.startCheckout, {
        currency,
        productIds: [productId],
      });
    };
    await pay("KES");
    expect(sent[0]).toMatchObject({
      payment_method_types: ["MOMO_KES"],
      // 7% is 87.50, and a phone wallet takes whole shillings.
      platform_fee: "88.00",
      pricing: { amount: "1250.00", currency: "KES" },
    });
    expect(sent[0]).not.toHaveProperty("payment_method_options");

    await pay("GBP");
    expect(sent[1]).toMatchObject({
      payment_method_options: { USD_CARD: { currencies: ["GBP"] } },
      platform_fee: "1.40",
      pricing: { amount: "9.00", currency: "GBP" },
    });
    expect(sent[1]).not.toHaveProperty("payment_method_types");

    await expect(pay("UGX")).rejects.toThrow("no price in Ugandan shillings");
    // Only naira needs its own balance.
    expect(nairaAsked).toBe(0);
  });

  test("naira is only taken once the store can keep it", async () => {
    const productId = await addProduct(seller, { priceNgn: 15_000 });
    const inNaira = () =>
      t.action(api.payments.startCheckout, {
        currency: "NGN",
        productIds: [productId],
      });
    nairaFails = true;
    signInAs(buyer);
    await expect(inNaira()).rejects.toThrow("Try again in a moment");
    expect(created).toBe(0);

    nairaFails = false;
    await inNaira();
    signInAs(await createUser(t));
    await inNaira();
    // Asked again after failing, then never again.
    expect(nairaAsked).toBe(2);
    expect(created).toBe(2);
  });

  test("an open checkout in the other currency isn't given back", async () => {
    const productId = await addProduct(seller, { priceNgn: 15_000 });
    signInAs(buyer);
    const first = await startCheckout([productId]);
    sessions.cs_new_1 = {
      checkout_id: "cs_new_1",
      status: "open",
      checkout_url: "https://checkout.test/cs_new_1",
    };
    const inNaira = () =>
      t.action(api.payments.startCheckout, {
        currency: "NGN",
        productIds: [productId],
      });

    const error = await inNaira().catch((e) => e);
    expect(error.data).toMatchObject({
      code: "CHECKOUT_OPEN",
      checkoutUrl: "https://checkout.test/cs_new_1",
    });
    expect(error.data.message).toContain("in US dollars");
    expect(created).toBe(1);

    // Once Bachs closes it, naira works.
    sessions.cs_new_1.status = "expired";
    const second = await inNaira();
    expect((await getOrder(first.orderId))?.status).toBe("cancelled");
    expect((await getOrder(second.orderId))?.currency).toBe("NGN");
  });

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

describe("startPayoutSetup", () => {
  const realFetch = globalThis.fetch;
  let calls: Array<{ body: unknown; path: string }>;
  let nairaFails: boolean;

  beforeEach(() => {
    process.env.BACHS_API_KEY = "sk_test_dummy";
    process.env.SITE_URL = "https://flik.test";
    calls = [];
    nairaFails = false;
    globalThis.fetch = ((input: string | URL | Request, init?: RequestInit) => {
      const path = new URL(String(input)).pathname;
      calls.push({ body: JSON.parse(String(init?.body)), path });
      if (path.endsWith("/account-links")) {
        return Promise.resolve(Response.json({ url: "https://bank.test" }));
      }
      return Promise.resolve(
        nairaFails && path !== "/v1/accounts"
          ? Response.json({ message: "busy" }, { status: 409 })
          : Response.json({ id: "acct_new" })
      );
    }) as typeof fetch;
  });

  afterEach(() => {
    globalThis.fetch = realFetch;
  });

  const holdsNaira = { balance_currencies: { NGN: true } };

  test("a new account is told to hold naira", async () => {
    const other = await createUser(t, { userType: "seller" });
    await addStore(other, { connected: false });
    signInAs(other);
    await t.action(api.payments.startPayoutSetup, {});
    expect(calls.map(({ path }) => path)).toEqual([
      "/v1/accounts",
      "/v1/accounts/acct_new",
      "/v1/accounts/acct_new/account-links",
    ]);
    expect(calls[1]?.body).toEqual(holdsNaira);
  });

  test("so is one from before naira prices", async () => {
    signInAs(seller);
    await t.action(api.payments.startPayoutSetup, {});
    expect(calls[0]).toEqual({
      body: holdsNaira,
      path: "/v1/accounts/acct_test",
    });
  });

  test("the bank page still opens when that fails", async () => {
    nairaFails = true;
    signInAs(seller);
    expect(await t.action(api.payments.startPayoutSetup, {})).toEqual({
      url: "https://bank.test",
    });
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
