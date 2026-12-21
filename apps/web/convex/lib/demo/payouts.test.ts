import { describe, expect, test } from "bun:test";
import { DEMO_BANK, demoPayoutSummary, startOfWeek } from "./payouts";

const DAY = 24 * 60 * 60 * 1000;
// Thursday 17 December 2026, noon UTC.
const NOW = Date.UTC(2026, 11, 17, 12);

describe("startOfWeek", () => {
  test("goes back to Monday midnight UTC", () => {
    expect(startOfWeek(NOW)).toBe(Date.UTC(2026, 11, 14));
    expect(startOfWeek(Date.UTC(2026, 11, 20, 23))).toBe(
      Date.UTC(2026, 11, 14)
    );
  });
});

describe("demoPayoutSummary", () => {
  const orders = [
    { paidAt: NOW - DAY, netMinor: 1000 },
    { paidAt: Date.UTC(2026, 11, 14, 9), netMinor: 2000 },
    { paidAt: Date.UTC(2026, 11, 9), netMinor: 3000 },
    { paidAt: Date.UTC(2026, 11, 8), netMinor: 500 },
    { paidAt: Date.UTC(2026, 11, 1), netMinor: 4000 },
  ];
  const summary = demoPayoutSummary(orders, NOW);

  test("splits recent money into pending and available", () => {
    expect(summary.balances).toEqual([
      { currency: "USD", availableMinor: 2000, pendingMinor: 1000 },
    ]);
  });

  test("pays out each past week on the following Monday, newest first", () => {
    expect(summary.payouts.map((p) => [p.createdAt, p.amountMinor])).toEqual([
      [Date.UTC(2026, 11, 14), 3500],
      [Date.UTC(2026, 11, 7), 4000],
    ]);
    expect(summary.paidOut).toEqual([{ currency: "USD", amountMinor: 7500 }]);
  });

  test("uses the made-up bank", () => {
    expect(summary.banks).toEqual([{ ...DEMO_BANK }]);
  });
});
