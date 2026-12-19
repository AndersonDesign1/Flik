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
      platformFeeMinor: 84,
      items: [{ productId, name: "Notion Planner", price: 12 }],
    });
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
        body = {
          items: [
            {
              id: "po_1",
              amount: "5.00",
              currency: "USD",
              status: "completed",
              created_at: "2026-12-01T10:00:00Z",
              destination: "pd_1",
            },
          ],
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
      ],
    });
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
