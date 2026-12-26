import { describe, expect, test } from "bun:test";
import { feeOn, GOODS, keepOf, usd } from "@/components/landing/goods";

describe("what a new store keeps", () => {
  test("a $29 kit leaves $25.60 after 10% + $0.50", () => {
    expect(feeOn(GOODS.box.price)).toBe(340);
    expect(usd(keepOf(GOODS.box.price))).toBe("$25.60");
  });

  test("free products have no fee", () => {
    expect(feeOn(0)).toBe(0);
    expect(keepOf(0)).toBe(0);
  });

  test("whole dollars drop their cents only when asked to", () => {
    expect(usd(2900)).toBe("$29.00");
    expect(usd(2900, true)).toBe("$29");
    expect(usd(2697, true)).toBe("$26.97");
  });
});
