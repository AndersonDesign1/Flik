import { describe, expect, test } from "bun:test";
import {
  CURRENCIES,
  FEE_LEVELS,
  FEES,
  feeLevelFor,
  feeOnSale,
  isCurrency,
  localPriceProblem,
  priceProblem,
  rulesFor,
  tallyMinor,
} from "./fees";

/** Bachs' standard fee on a card from outside the US, with 3D Secure. */
const bachsCost = (cents: number) => cents * 0.065 + 43;

/** Bachs' fee on a Nigerian card, never more than ₦2,000. */
const nairaCardCost = (kobo: number) => Math.min(kobo * 0.02, 200_000);

describe("feeLevelFor", () => {
  test("starts at 10% and drops as a store sells more", () => {
    expect(feeLevelFor(0).percent).toBe(10);
    expect(feeLevelFor(99_999).percent).toBe(10);
    expect(feeLevelFor(100_000).percent).toBe(9);
    expect(feeLevelFor(499_999).percent).toBe(9);
    expect(feeLevelFor(500_000).percent).toBe(8);
    expect(feeLevelFor(90_000_000).percent).toBe(8);
  });
});

describe("feeOnSale", () => {
  test("is the percentage plus 50 cents", () => {
    expect(feeOnSale(2900, 10)).toBe(340);
    expect(feeOnSale(2900, 9)).toBe(311);
    expect(feeOnSale(2900, 8)).toBe(282);
  });

  test("never takes the whole sale, which Bachs refuses", () => {
    expect(feeOnSale(40, 10)).toBe(39);
    expect(feeOnSale(2, 10)).toBe(1);
  });

  test("refuses orders too small to split", () => {
    expect(() => feeOnSale(1, 10)).toThrow();
    expect(() => feeOnSale(0, 10)).toThrow();
  });

  test("covers what a foreign card costs Flik, at every level", () => {
    for (const { percent } of FEE_LEVELS) {
      for (const cents of [100, 500, 2900, 20_000, 100_000]) {
        expect(feeOnSale(cents, percent)).toBeGreaterThan(bachsCost(cents));
      }
    }
  });
});

describe("naira fees", () => {
  test("start at 5% and drop as a store sells more", () => {
    expect(feeLevelFor(0, "NGN").percent).toBe(5);
    expect(feeLevelFor(99_999_999, "NGN").percent).toBe(5);
    expect(feeLevelFor(100_000_000, "NGN").percent).toBe(4);
    expect(feeLevelFor(499_999_999, "NGN").percent).toBe(4);
    expect(feeLevelFor(500_000_000, "NGN").percent).toBe(3.5);
  });

  test("are the percentage plus ₦100, waived under ₦2,500", () => {
    expect(feeOnSale(1_500_000, 5, "NGN")).toBe(85_000);
    expect(feeOnSale(1_500_000, 3.5, "NGN")).toBe(62_500);
    expect(feeOnSale(250_000, 5, "NGN")).toBe(22_500);
    expect(feeOnSale(249_999, 5, "NGN")).toBe(12_500);
    expect(feeOnSale(10_000, 5, "NGN")).toBe(500);
  });

  test("cover what a Nigerian card costs Flik, at every level", () => {
    for (const { percent } of FEES.naira.levels) {
      for (const naira of [100, 2499, 2500, 15_000, 100_000, 10_000_000]) {
        const kobo = naira * 100;
        expect(feeOnSale(kobo, percent, "NGN")).toBeGreaterThan(
          nairaCardCost(kobo)
        );
      }
    }
  });
});

describe("fees in other currencies", () => {
  test("cards pay the dollar fee in their own currency", () => {
    expect(feeOnSale(2000, 10, "GBP")).toBe(250);
    expect(feeLevelFor(100_000, "EUR").percent).toBe(9);
  });

  test("mobile money pays a percentage only, in whole shillings", () => {
    expect(feeOnSale(120_000, 7, "KES")).toBe(8400);
    expect(feeOnSale(123_300, 6.5, "KES")).toBe(8000);
    expect(feeOnSale(9950, 7, "GHS")).toBe(697);
    expect(feeLevelFor(500_000, "KES").percent).toBe(6);
  });

  test("cover what Bachs takes in every currency, at every level", () => {
    for (const currency of CURRENCIES) {
      const { kind, max, min } = rulesFor(currency);
      if (kind === "naira") {
        continue;
      }
      for (const { percent } of FEES[kind].levels) {
        for (const amount of [min, max / 2, max]) {
          const minor = amount * 100;
          expect(feeOnSale(minor, percent, currency)).toBeGreaterThan(
            kind === "card" ? bachsCost(minor) : minor * 0.045
          );
        }
      }
    }
  });

  test("every limit fits what Bachs takes, with room for the rate", () => {
    for (const currency of CURRENCIES) {
      const { kind, max, perDollar } = rulesFor(currency);
      if (currency !== "USD" && kind !== "naira") {
        expect(max / perDollar).toBeLessThan(kind === "card" ? 950 : 4000);
      }
    }
  });

  test("everything but naira counts in dollars", () => {
    expect(tallyMinor(1_500_000, "NGN")).toBe(1_500_000);
    expect(tallyMinor(130_000, "KES")).toBe(1000);
    expect(tallyMinor(2900, "USD")).toBe(2900);
  });
});

test("localPriceProblem takes a price Bachs can charge", () => {
  for (const naira of [100, 7_000_000]) {
    expect(localPriceProblem(12, naira, "NGN")).toBeNull();
  }
  for (const naira of [0, -5, 99, 7_000_001, Number.NaN]) {
    expect(localPriceProblem(12, naira, "NGN")).toContain("between");
  }
  expect(localPriceProblem(0, 5000, "NGN")).toContain("free");
  expect(localPriceProblem(12, 1200.5, "KES")).toContain("whole number");
  for (const pounds of [9.99, 8.29, 19.9, 512.35]) {
    expect(localPriceProblem(12, pounds, "GBP")).toBeNull();
  }
  expect(localPriceProblem(12, 9.999, "GBP")).toContain("two decimal");
});

test("priceProblem takes free, or a price a card can pay", () => {
  for (const price of [0, 1, 12.5, 1000]) {
    expect(priceProblem(price)).toBeNull();
  }
  for (const price of [-1, 0.5, 1000.01, Number.NaN]) {
    expect(priceProblem(price)).toContain("between");
  }
});

test("isCurrency knows the codes Flik sells in", () => {
  expect(["USD", "NGN", "GBP"].every(isCurrency)).toBe(true);
  expect(["usd", "ZAR", "", undefined].some(isCurrency)).toBe(false);
});
