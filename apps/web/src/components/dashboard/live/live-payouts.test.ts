import { describe, expect, test } from "bun:test";
import { moneyByCurrency } from "./live-payouts";

const balance = (currency: string, availableMinor: number) => ({
  availableMinor,
  currency,
  pendingMinor: 0,
});

describe("moneyByCurrency", () => {
  test("a naira-only store leads with naira", () => {
    const rows = moneyByCurrency({
      balances: [balance("USD", 0), balance("NGN", 1_500_000)],
      paidOut: [],
    });
    expect(rows.map((row) => row.currency)).toEqual(["NGN"]);
  });

  test("two currencies stay on their own rows, the most money first", () => {
    const rows = moneyByCurrency({
      balances: [balance("NGN", 1_500_000), balance("USD", 900)],
      paidOut: [{ amountMinor: 500_000, currency: "NGN" }],
    });
    expect(
      rows.map((row) => [row.currency, row.availableMinor, row.paidOutMinor])
    ).toEqual([
      ["NGN", 1_500_000, 500_000],
      ["USD", 900, 0],
    ]);
  });

  test("money already paid out doesn't put an empty balance first", () => {
    const rows = moneyByCurrency({
      balances: [balance("NGN", 0), balance("USD", 10_000)],
      paidOut: [{ amountMinor: 28_000_000, currency: "NGN" }],
    });
    expect(rows.map((row) => row.currency)).toEqual(["USD", "NGN"]);
  });

  test("a new store sees zero dollars", () => {
    expect(moneyByCurrency({ balances: [], paidOut: [] })).toEqual([
      { availableMinor: 0, currency: "USD", paidOutMinor: 0, pendingMinor: 0 },
    ]);
  });
});
