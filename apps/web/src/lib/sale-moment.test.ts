import { describe, expect, test } from "bun:test";
import { byDay } from "./notification-days";
import type { RungSale } from "./sale-moment";
import { momentFor } from "./sale-moment";

const sale = (at: number, more: Partial<RungSale> = {}): RungSale => ({
  amountMinor: 1000,
  at,
  currency: "USD",
  id: `sale-${at}`,
  kind: "sale",
  party: "Ines",
  product: "Mobile UI kit",
  unread: true,
  ...more,
});

describe("momentFor", () => {
  test("the first sale ever gets the whole screen, even if it came while away", () => {
    expect(momentFor([sale(5)], null)).toMatchObject({ count: 1, first: true });
  });

  test("a first sale that was already seen elsewhere stays quiet", () => {
    expect(momentFor([sale(5, { unread: false })], null)).toBeNull();
  });

  test("a new browser doesn’t ring for old sales", () => {
    expect(momentFor([sale(9), sale(5)], null)).toBeNull();
  });

  test("sales since the last ring come together, once", () => {
    const items = [sale(9), sale(8), sale(5)];
    expect(momentFor(items, 5)).toMatchObject({
      count: 2,
      first: false,
      latest: { at: 9 },
      totals: [{ amountMinor: 2000, currency: "USD" }],
    });
    expect(momentFor(items, 9)).toBeNull();
  });

  test("sales in two currencies ring together but aren't added up", () => {
    const items = [
      sale(9, { amountMinor: 1_500_000, currency: "NGN" }),
      sale(8, { amountMinor: 2900 }),
      sale(7, { amountMinor: 500_000, currency: "NGN" }),
    ];
    expect(momentFor(items, 5)).toMatchObject({
      count: 3,
      totals: [
        { amountMinor: 2_000_000, currency: "NGN" },
        { amountMinor: 2900, currency: "USD" },
      ],
    });
  });

  test("buying something yourself never rings", () => {
    expect(momentFor([sale(9, { kind: "purchase" })], 0)).toBeNull();
  });
});

test("byDay puts notifications under today, yesterday and dates", () => {
  const now = new Date(2026, 11, 17, 12).getTime();
  const at = (day: number, hour: number) => ({
    at: new Date(2026, 11, day, hour).getTime(),
  });
  const days = byDay([at(17, 11), at(17, 1), at(16, 23), at(3, 9)], now);
  expect(days.map((day) => [day.label, day.items.length])).toEqual([
    ["Today", 2],
    ["Yesterday", 1],
    ["December 3", 1],
  ]);
});
