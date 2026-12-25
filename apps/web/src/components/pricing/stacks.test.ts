import { describe, expect, test } from "bun:test";
import { cheapest, costOf } from "./stacks";

describe("what a month costs", () => {
  test("is the plan plus its share, in cents", () => {
    expect(costOf("starter", 1000)).toBe(7000);
    expect(costOf("pro", 1000)).toBe(7900);
    expect(costOf("business", 1000)).toBe(10_900);
  });

  test("changes hands at the break-evens", () => {
    expect(cheapest(0)).toEqual(["starter"]);
    expect(cheapest(1450)).toEqual(["starter", "pro"]);
    expect(cheapest(2500)).toEqual(["pro", "business"]);
    expect(cheapest(5000)).toEqual(["business"]);
  });
});
