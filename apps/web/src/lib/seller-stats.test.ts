import { describe, expect, test } from "bun:test";
import type { Sale } from "./seller-stats";
import {
  currenciesOf,
  customersFrom,
  DAY_MS,
  dailyRevenue,
  formatCompactMoney,
  formatMoney,
  formatTotals,
  monthlyRevenue,
  orderNumber,
  percentChange,
  pickCurrency,
  salesIn,
  startOfLastDays,
  sumByCurrency,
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

describe("sales in two currencies", () => {
  const naira = (overrides: Partial<Sale> = {}) =>
    sale({
      amountMinor: 1_500_000,
      currency: "NGN",
      items: [{ name: "Planner", price: 15_000, productId: "p1" }],
      orderId: "naira-1",
      platformFeeMinor: 150_000,
      ...overrides,
    });
  // Ada pays in both. Her naira sale is the most recent.
  const mixed = [sale({ paidAt: now - DAY_MS }), naira({ paidAt: now })];
  const dollars = salesIn(mixed, "USD");
  const nairas = salesIn(mixed, "NGN");

  test("the most recent sale's currency comes first, whatever the order", () => {
    expect(currenciesOf(mixed)).toEqual(["NGN", "USD"]);
    expect(currenciesOf([...mixed].reverse())).toEqual(["NGN", "USD"]);
    expect(currenciesOf([])).toEqual([]);
  });

  test("a free order doesn't decide the starting currency", () => {
    const free = sale({ amountMinor: 0, paidAt: now });
    expect(currenciesOf([free, naira({ paidAt: now - DAY_MS })])).toEqual([
      "NGN",
      "USD",
    ]);
    expect(currenciesOf([free])).toEqual(["USD"]);
  });

  test("a screen starts on the latest currency and keeps the chosen one", () => {
    expect(pickCurrency(["NGN", "USD"], null)).toBe("NGN");
    expect(pickCurrency(["NGN", "USD"], "USD")).toBe("USD");
    expect(pickCurrency(["NGN", "USD"], null, "USD")).toBe("USD");
    // A currency the store never sold in, such as from an old link.
    expect(pickCurrency(["USD"], "NGN")).toBe("USD");
    expect(pickCurrency(["USD"], null, "NGN")).toBe("USD");
    expect(pickCurrency([], null)).toBe("USD");
  });

  test("totals keep each currency to itself", () => {
    expect(totalsBetween(dollars, 0, now + 1)).toMatchObject({
      customers: 1,
      netMinor: 465,
      orders: 1,
      revenueMinor: 500,
    });
    expect(totalsBetween(nairas, 0, now + 1)).toMatchObject({
      customers: 1,
      netMinor: 1_350_000,
      orders: 1,
      revenueMinor: 1_500_000,
    });
  });

  test("daily and monthly revenue keep each currency to itself", () => {
    expect(dailyRevenue(dollars, now).slice(-2)).toEqual([
      { name: "Dec 18", total: 5 },
      { name: "Dec 19", total: 0 },
    ]);
    expect(dailyRevenue(nairas, now).slice(-2)).toEqual([
      { name: "Dec 18", total: 0 },
      { name: "Dec 19", total: 15_000 },
    ]);
    expect(monthlyRevenue(dollars, now).at(-1)?.total).toBe(5);
    expect(monthlyRevenue(nairas, now).at(-1)?.total).toBe(15_000);
  });

  test("a product sold in both has one total for each", () => {
    expect(topProducts(dollars)).toEqual([
      { name: "Planner", productId: "p1", revenueMinor: 500, unitsSold: 1 },
    ]);
    expect(topProducts(nairas)).toEqual([
      {
        name: "Planner",
        productId: "p1",
        revenueMinor: 1_500_000,
        unitsSold: 1,
      },
    ]);
  });

  test("a customer who paid in both has one total for each", () => {
    expect(customersFrom(dollars).map((c) => c.spentMinor)).toEqual([500]);
    expect(customersFrom(nairas).map((c) => c.spentMinor)).toEqual([1_500_000]);
    expect(formatTotals(sumByCurrency([...mixed, sale()]))).toBe(
      "$10.00 and ₦15,000"
    );
  });
});

describe("formatting", () => {
  test("naira has no empty kobo, and dollars keep their cents", () => {
    expect(formatMoney(1_500_000, "NGN")).toBe("₦15,000");
    expect(formatMoney(1_500_050, "NGN")).toBe("₦15,000.50");
    expect(formatMoney(0, "NGN")).toBe("₦0");
    expect(formatMoney(2900)).toBe("$29.00");
  });

  test("short money for axes takes a currency", () => {
    expect(formatCompactMoney(15_000, "NGN")).toBe("₦15K");
    expect(formatCompactMoney(1250)).toBe("$1.3K");
  });

  test("money and order numbers", () => {
    expect(formatMoney(125_050)).toBe("$1,250.50");
    expect(orderNumber("jx76nwr3n2y6w5dnzr0r697sw98mdya3")).toBe("#8MDYA3");
  });
});
