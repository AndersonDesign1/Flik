import { describe, expect, test } from "bun:test";
import { FEE_LEVELS, feeLevelFor, feeOnSale } from "./fees";

/** Bachs' standard fee on a card from outside the US, with 3D Secure. */
const bachsCost = (cents: number) => cents * 0.065 + 43;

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
