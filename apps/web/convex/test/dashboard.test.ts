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
let productId: Id<"products">;

beforeEach(async () => {
  t = createTestBackend();
  seller = await createUser(t, { userType: "seller", name: "Sam Seller" });
  buyer = await createUser(t, {
    name: "Ada Buyer",
    email: "ada@flik.test",
  });
  const now = Date.now();
  productId = await t.run(async (ctx) => {
    await ctx.db.insert("stores", {
      name: "Sam's store",
      slug: "sams-store",
      ownerId: seller._id,
      status: "active",
      bachsAccountId: "acct_test",
      createdAt: now,
      updatedAt: now,
    });
    return await ctx.db.insert("products", {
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
  });
});

async function paidOrder() {
  signInAs(buyer);
  const { orderId } = await t.mutation(internal.payments.createPendingOrder, {
    productIds: [productId],
  });
  await t.mutation(internal.payments.attachCheckout, {
    orderId,
    checkoutId: `cs_${orderId}`,
    checkoutUrl: "https://checkout.test",
  });
  await t.mutation(internal.payments.handleBachsEvent, {
    eventId: `evt_${orderId}`,
    type: "checkout.completed",
    data: {
      checkout_id: `cs_${orderId}`,
      payment_status: "paid",
      amount: "12.00",
      currency: "USD",
      metadata: { order_id: orderId },
    },
  });
  return orderId;
}

describe("listMySales", () => {
  test("sales are ordered by when they were paid, not when checkout opened", async () => {
    const opened = await paidOrder();
    // A checkout opened after it, and paid straight away.
    const second = await t.run(async (ctx) => {
      const order = await ctx.db.get(opened);
      if (!order) {
        throw new Error("order missing");
      }
      const { _id, _creationTime, ...rest } = order;
      return await ctx.db.insert("orders", {
        ...rest,
        createdAt: order.createdAt + 1000,
        paidAt: order.createdAt + 2000,
      });
    });
    // The first checkout was paid last, so it is the newest sale.
    await t.run(async (ctx) => {
      await ctx.db.patch(opened, { paidAt: Date.now() + 60_000 });
    });

    signInAs(seller);
    const { sales } = await t.query(api.dashboard.listMySales, {});
    expect(sales.map((sale) => sale.orderId)).toEqual([opened, second]);
  });

  test("the seller sees paid orders with the buyer and Flik's fee", async () => {
    const orderId = await paidOrder();
    // An abandoned checkout is not a sale.
    await t.run(async (ctx) => {
      const order = await ctx.db.get(orderId);
      if (order) {
        const { _id, _creationTime, ...rest } = order;
        await ctx.db.insert("orders", { ...rest, status: "pending" });
      }
    });

    signInAs(seller);
    const result = await t.query(api.dashboard.listMySales, {});

    expect(result.hasStore).toBe(true);
    expect(result.sales).toHaveLength(1);
    expect(result.sales[0]).toMatchObject({
      orderId,
      buyerName: "Ada Buyer",
      buyerEmail: "ada@flik.test",
      amountMinor: 1200,
      platformFeeMinor: 170,
      items: [{ productId, name: "Notion Planner", price: 12 }],
    });
  });

  test("each sale keeps the currency it was paid in", async () => {
    const dollars = await paidOrder();
    await t.run(async (ctx) => {
      const order = await ctx.db.get(dollars);
      if (!order) {
        throw new Error("order missing");
      }
      const { _id, _creationTime, ...rest } = order;
      await ctx.db.insert("orders", {
        ...rest,
        amountMinor: 1_500_000,
        currency: "NGN",
        paidAt: Date.now() + 60_000,
      });
    });

    signInAs(seller);
    const { sales } = await t.query(api.dashboard.listMySales, {});
    expect(sales.map((sale) => [sale.currency, sale.amountMinor])).toEqual([
      ["NGN", 1_500_000],
      ["USD", 1200],
    ]);
  });

  test("buyers and other sellers see none of it", async () => {
    await paidOrder();

    signInAs(buyer);
    expect((await t.query(api.dashboard.listMySales, {})).sales).toEqual([]);
    signInAs(await createUser(t, { userType: "seller" }));
    expect((await t.query(api.dashboard.listMySales, {})).sales).toEqual([]);
    signInAs(null);
    expect(await t.query(api.dashboard.listMySales, {})).toEqual({
      hasStore: false,
      sales: [],
      truncated: false,
    });
  });
});

describe("getMyProductAccess", () => {
  test("tells the product page who already has the product", async () => {
    signInAs(buyer);
    expect(
      await t.query(api.payments.getMyProductAccess, { productId })
    ).toBeNull();

    await paidOrder();
    signInAs(buyer);
    expect(await t.query(api.payments.getMyProductAccess, { productId })).toBe(
      "owned"
    );

    signInAs(seller);
    expect(await t.query(api.payments.getMyProductAccess, { productId })).toBe(
      "seller"
    );
  });

  test("an id that isn't a product is just null", async () => {
    signInAs(buyer);
    expect(
      await t.query(api.payments.getMyProductAccess, { productId: "nope" })
    ).toBeNull();
  });
});

describe("getMyPayoutSummary", () => {
  const realFetch = globalThis.fetch;
  let seen: Array<{ url: string; account: string | null }>;

  beforeEach(() => {
    process.env.BACHS_API_KEY = "sk_test_dummy";
    seen = [];
    globalThis.fetch = ((input: string | URL | Request, init?: RequestInit) => {
      const url = String(input);
      const headers = new Headers(init?.headers);
      seen.push({ url, account: headers.get("X-Account-Id") });
      let body: unknown = {};
      if (url.includes("/v1/balances")) {
        body = {
          balances: [
            {
              currency: "USD",
              available_balance: "9.30",
              pending_balance: "1.00",
              reserve_balance: "0.50",
            },
          ],
        };
      } else if (url.includes("/v1/payouts/destinations")) {
        body = {
          destinations: [
            {
              id: "pd_1",
              bank_name: "Nombank MFB",
              account_number: "0123456789",
              currency: "NGN",
              is_default: true,
              is_usable: true,
            },
          ],
        };
      } else if (url.includes("/v1/payouts")) {
        // Two pages: the newest payout, then an older one past the first
        // page, which still counts toward "Paid out".
        const offset = Number(new URL(url).searchParams.get("offset") ?? 0);
        body =
          offset === 0
            ? {
                items: [
                  {
                    id: "po_1",
                    amount: "5.00",
                    currency: "USD",
                    status: "completed",
                    created_at: "2026-12-01T10:00:00Z",
                    destination: "pd_1",
                  },
                  {
                    id: "po_2",
                    amount: "1.00",
                    currency: "USD",
                    status: "failed",
                    created_at: "2026-11-30T10:00:00Z",
                    destination: "pd_1",
                  },
                ],
                pagination: { has_more: true },
              }
            : {
                items: [
                  {
                    id: "po_0",
                    amount: "2.50",
                    currency: "USD",
                    status: "paid",
                    created_at: "2026-11-01T10:00:00Z",
                    destination: "pd_1",
                  },
                ],
                pagination: { has_more: false },
              };
      }
      return Promise.resolve(Response.json(body));
    }) as typeof fetch;
  });

  afterEach(() => {
    globalThis.fetch = realFetch;
  });

  test("reads the seller's own Bachs balance, banks and payouts", async () => {
    signInAs(seller);
    const summary = await t.action(api.dashboard.getMyPayoutSummary, {});

    expect(summary).toEqual({
      connected: true,
      balances: [{ currency: "USD", availableMinor: 930, pendingMinor: 150 }],
      banks: [
        {
          id: "pd_1",
          label: "Nombank MFB •••• 6789",
          currency: "NGN",
          isDefault: true,
          isUsable: true,
        },
      ],
      payouts: [
        {
          id: "po_1",
          amountMinor: 500,
          currency: "USD",
          status: "completed",
          createdAt: Date.parse("2026-12-01T10:00:00Z"),
          bank: "Nombank MFB •••• 6789",
        },
        {
          id: "po_2",
          amountMinor: 100,
          currency: "USD",
          status: "failed",
          createdAt: Date.parse("2026-11-30T10:00:00Z"),
          bank: "Nombank MFB •••• 6789",
        },
        {
          id: "po_0",
          amountMinor: 250,
          currency: "USD",
          status: "paid",
          createdAt: Date.parse("2026-11-01T10:00:00Z"),
          bank: "Nombank MFB •••• 6789",
        },
      ],
      // Paid and completed payouts on every page; the failed one doesn't count.
      paidOut: [{ currency: "USD", amountMinor: 750 }],
      paidOutComplete: true,
    });
    expect(
      seen.filter((call) => call.url.includes("/v1/payouts?")).length
    ).toBe(2);
    expect(seen.every((call) => call.account === "acct_test")).toBe(true);
  });

  test("a store without a Bachs account isn't connected, and Bachs isn't called", async () => {
    signInAs(buyer);
    expect(await t.action(api.dashboard.getMyPayoutSummary, {})).toEqual({
      connected: false,
    });
    expect(seen).toEqual([]);
  });
});
