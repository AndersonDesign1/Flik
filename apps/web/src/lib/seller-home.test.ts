import { describe, expect, test } from "bun:test";
import { dailyMetric, firstName, greeting, setupSteps } from "./seller-home";
import type { Sale } from "./seller-stats";

const now = new Date(2026, 11, 20, 23, 0).getTime();
const sale = (day: number, hour: number, buyer: string, minor = 500): Sale => ({
  amountMinor: minor,
  buyerEmail: `${buyer}@example.com`,
  buyerId: buyer,
  buyerName: buyer,
  currency: "usd",
  items: [{ name: "File", price: minor / 100, productId: "p" }],
  orderId: `${day}-${hour}-${buyer}`,
  paidAt: new Date(2026, 11, day, hour).getTime(),
  platformFeeMinor: 35,
});
const sales = [sale(19, 14, "a"), sale(19, 21, "a"), sale(20, 9, "b", 1200)];

describe("dailyMetric", () => {
  test("puts each sale on its own calendar day, today last", () => {
    const revenue = dailyMetric(sales, now, "revenue", 3);
    expect(revenue).toEqual([0, 10, 12]);
  });

  test("net takes Flik's fee off", () => {
    expect(dailyMetric(sales, now, "net", 2)).toEqual([9.3, 11.65]);
  });

  test("orders count sales and customers count buyers", () => {
    expect(dailyMetric(sales, now, "orders", 2)).toEqual([2, 1]);
    expect(dailyMetric(sales, now, "customers", 2)).toEqual([1, 1]);
  });

  test("units count products and average splits a day's sales", () => {
    expect(dailyMetric(sales, now, "units", 2)).toEqual([2, 1]);
    expect(dailyMetric(sales, now, "average", 3)).toEqual([0, 5, 12]);
  });

  test("ignores sales outside the window", () => {
    expect(dailyMetric([sale(1, 10, "z")], now, "revenue", 7)).toEqual([
      0, 0, 0, 0, 0, 0, 0,
    ]);
  });
});

describe("greeting", () => {
  test("follows the clock", () => {
    expect(greeting(8)).toBe("Good morning");
    expect(greeting(13)).toBe("Good afternoon");
    expect(greeting(22)).toBe("Good evening");
  });
});

describe("firstName", () => {
  test("takes the first word and skips emails", () => {
    expect(firstName("Andy Claude")).toBe("Andy");
    expect(firstName("andy@example.com")).toBe("");
    expect(firstName(undefined)).toBe("");
  });
});

describe("setupSteps", () => {
  test("marks what's done, in order", () => {
    const steps = setupSteps({
      bankAdded: false,
      hasProduct: true,
      hasSale: false,
      hasStore: true,
    });
    expect(steps.map((s) => s.id)).toEqual([
      "store",
      "product",
      "bank",
      "sale",
    ]);
    expect(steps.filter((s) => s.done)).toHaveLength(2);
  });
});
