import { describe, expect, test } from "bun:test";
import {
  FEE_LEVELS,
  FEES,
  feeLevelFor,
  feeOnSale,
  isCurrency,
  priceNgnProblem,
  priceProblem,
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
    for (const { percent } of FEES.NGN.levels) {
      for (const naira of [100, 2499, 2500, 15_000, 100_000, 10_000_000]) {
        const kobo = naira * 100;
        expect(feeOnSale(kobo, percent, "NGN")).toBeGreaterThan(
          nairaCardCost(kobo)
        );
      }
    }
  });
});

describe("priceNgnProblem", () => {
  test("takes no price, or one Bachs can charge", () => {
    expect(priceNgnProblem(12, undefined)).toBeNull();
    expect(priceNgnProblem(0, undefined)).toBeNull();
    expect(priceNgnProblem(12, 100)).toBeNull();
    expect(priceNgnProblem(12, 7_000_000)).toBeNull();
  });

  test("refuses a price that's out of range or on a free product", () => {
    for (const naira of [0, -5, 99, 7_000_001, Number.NaN]) {
      expect(priceNgnProblem(12, naira)).toContain("between");
    }
    expect(priceNgnProblem(0, 5000)).toContain("free");
  });
});

test("priceProblem takes free, or a price a card can pay", () => {
  for (const price of [0, 1, 12.5, 1000]) {
    expect(priceProblem(price)).toBeNull();
  }
  for (const price of [-1, 0.5, 1000.01, Number.NaN]) {
    expect(priceProblem(price)).toContain("between");
  }
});

test("isCurrency knows dollars and naira only", () => {
  expect(["USD", "NGN"].every(isCurrency)).toBe(true);
  expect(["usd", "GBP", "", undefined].some(isCurrency)).toBe(false);
});
