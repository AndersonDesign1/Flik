import { describe, expect, test } from "bun:test";
import type { Sale } from "@/lib/seller-stats";
import { DAY_MS, salesIn } from "@/lib/seller-stats";
import { homeKpis, salesPeriods } from "./metrics";

const now = new Date(2026, 11, 19, 12).getTime();
const sale = (
  amountMinor: number,
  currency: string,
  daysAgo: number
): Sale => ({
  amountMinor,
  buyerEmail: "ada@example.com",
  buyerId: "ada",
  buyerName: "Ada",
  currency,
  items: [{ name: "Planner", price: amountMinor / 100, productId: "p1" }],
  orderId: `${currency}-${daysAgo}`,
  paidAt: now - daysAgo * DAY_MS,
  platformFeeMinor: 0,
});
const sales = [
  sale(1_500_000, "NGN", 1),
  sale(2900, "USD", 2),
  sale(1_000_000, "NGN", 8),
  sale(5800, "USD", 9),
];

describe("figures for one of two currencies", () => {
  test("money, counts and changes all follow the chosen one", () => {
    const [naira, , nairaOrders] = homeKpis(
      salesIn(sales, "NGN"),
      now,
      7,
      "NGN"
    );
    expect(naira.value).toBe("₦15,000");
    expect(naira.format(15_000)).toBe("₦15,000");
    expect(naira.change).toEqual({ label: "50.0%", up: true });
    expect(nairaOrders.value).toBe("1");

    const [dollars] = homeKpis(salesIn(sales, "USD"), now, 7, "USD");
    expect(dollars.value).toBe("$29.00");
    expect(dollars.change).toEqual({ label: "50.0%", up: false });
  });

  test("the sales chart's totals follow it too", () => {
    const totals = (currency: string) =>
      salesPeriods(salesIn(sales, currency), now).map((p) => p.totalMinor);
    expect(totals("NGN")).toEqual([2_500_000, 2_500_000]);
    expect(totals("USD")).toEqual([8700, 8700]);
  });
});
