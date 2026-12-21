import { describe, expect, test } from "bun:test";
import type { Sale } from "./seller-stats";
import {
  customersFrom,
  DAY_MS,
  dailyRevenue,
  formatMoney,
  monthlyRevenue,
  orderNumber,
  percentChange,
  startOfLastDays,
  topProducts,
  totalsBetween,
} from "./seller-stats";

const now = new Date(2026, 11, 19, 12).getTime();

function sale(overrides: Partial<Sale> = {}): Sale {
  return {
    amountMinor: 500,
    buyerEmail: "ada@example.com",
    buyerId: "buyer-ada",
    buyerName: "Ada",
    currency: "USD",
    items: [{ name: "Planner", price: 5, productId: "p1" }],
    orderId: "order-1",
    paidAt: now - DAY_MS,
    platformFeeMinor: 35,
    ...overrides,
  };
}

describe("totalsBetween", () => {
  test("adds up revenue, fees, earnings and distinct customers in range", () => {
    const sales = [
      sale(),
      sale({ orderId: "o2", amountMinor: 1000, platformFeeMinor: 70 }),
      sale({ orderId: "o3", buyerId: "buyer-bo" }),
      sale({ orderId: "old", paidAt: now - 40 * DAY_MS }),
    ];

    expect(totalsBetween(sales, now - 30 * DAY_MS, now + 1)).toEqual({
      customers: 2,
      feeMinor: 140,
      netMinor: 1860,
      orders: 3,
      revenueMinor: 2000,
      unitsSold: 3,
    });
  });
});

describe("percentChange", () => {
  test("compares with the period before", () => {
    expect(percentChange(150, 100)).toEqual({ label: "50.0%", up: true });
    expect(percentChange(50, 100)).toEqual({ label: "50.0%", up: false });
    expect(percentChange(1004, 1000)).toEqual({ label: "0.4%", up: true });
  });

  test("says nothing when there's no earlier period to compare", () => {
    expect(percentChange(100, 0)).toBeUndefined();
  });
});

describe("charts", () => {
  test("monthly revenue covers 12 months ending this month, in dollars", () => {
    const series = monthlyRevenue(
      [sale(), sale({ paidAt: new Date(2026, 0, 3).getTime() })],
      now
    );
    expect(series).toHaveLength(12);
    expect(series.at(-1)).toEqual({ name: "Dec", total: 5 });
    expect(series[0]).toEqual({ name: "Jan", total: 5 });
  });

  test("daily revenue covers the last 30 days ending today", () => {
    const series = dailyRevenue([sale({ paidAt: now })], now);
    expect(series).toHaveLength(30);
    expect(series.at(-1)).toEqual({ name: "Dec 19", total: 5 });
  });

  test("the 30-day totals start where the daily chart's first bar does", () => {
    const from = startOfLastDays(now, 30);
    expect(from).toBe(new Date(2026, 10, 20).getTime());
    // Paid in the first hour of the first bar: in the chart and the totals.
    const early = sale({ paidAt: from + 60_000 });
    expect(dailyRevenue([early], now)[0]).toEqual({ name: "Nov 20", total: 5 });
    expect(totalsBetween([early], from, now + 1).orders).toBe(1);
    // A minute before the first bar: in neither.
    const before = sale({ paidAt: from - 60_000 });
    expect(dailyRevenue([before], now).every((d) => d.total === 0)).toBe(true);
    expect(totalsBetween([before], from, now + 1).orders).toBe(0);
  });
});

describe("topProducts and customers", () => {
  test("ranks products by revenue", () => {
    const sales = [
      sale(),
      sale({ items: [{ name: "Course", price: 20, productId: "p2" }] }),
    ];
    expect(topProducts(sales).map((p) => p.name)).toEqual([
      "Course",
      "Planner",
    ]);
  });

  test("groups orders by buyer, biggest spender first", () => {
    const customers = customersFrom([
      sale(),
      sale({ orderId: "o2", paidAt: now }),
      sale({ buyerId: "buyer-bo", buyerName: "Bo", amountMinor: 2000 }),
    ]);
    expect(customers.map((c) => [c.name, c.orders, c.spentMinor])).toEqual([
      ["Bo", 1, 2000],
      ["Ada", 2, 1000],
    ]);
    expect(customers[1].lastOrderAt).toBe(now);
    expect(customers[1].products).toEqual(["Planner"]);
  });
});

describe("formatting", () => {
  test("money and order numbers", () => {
    expect(formatMoney(125_050)).toBe("$1,250.50");
    expect(orderNumber("jx76nwr3n2y6w5dnzr0r697sw98mdya3")).toBe("#8MDYA3");
  });
});
