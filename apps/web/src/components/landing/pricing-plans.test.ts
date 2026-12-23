import { describe, expect, test } from "bun:test";
import {
  bestPlans,
  breakEven,
  monthOn,
} from "@/components/landing/pricing-plans";

describe("a month on each plan", () => {
  test("takes the percentage from every sale and the plan price once", () => {
    expect(monthOn("starter", 2900, 80)).toEqual({
      fee: 16_240,
      keep: 215_760,
      sales: 232_000,
    });
    expect(monthOn("pro", 2900, 80).keep).toBe(217_500);
    expect(monthOn("business", 2900, 80).keep).toBe(217_140);
  });

  test("rounds the fee to the cent on each sale", () => {
    // 7% of $5.50 is 38.5 cents, charged as 39 each time.
    expect(monthOn("starter", 550, 3).fee).toBe(117);
  });

  test("can leave less than nothing when the plan costs more than sales", () => {
    expect(monthOn("business", 500, 1).keep).toBe(-7415);
  });
});

describe("which plan keeps the most", () => {
  test("Pro pays for itself at $1,450 a month, Business at $2,500", () => {
    expect(breakEven("starter", "pro")).toBe(145_000);
    expect(breakEven("pro", "business")).toBe(250_000);
  });

  test("changes hands either side of the break-even", () => {
    expect(bestPlans(2900, 49)).toEqual(["starter"]);
    expect(bestPlans(2900, 51)).toEqual(["pro"]);
    expect(bestPlans(5000, 51)).toEqual(["business"]);
  });

  test("names every plan in a tie", () => {
    expect(bestPlans(2900, 50)).toEqual(["starter", "pro"]);
    expect(bestPlans(5000, 50)).toEqual(["pro", "business"]);
  });
});
