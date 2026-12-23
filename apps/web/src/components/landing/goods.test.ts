import { describe, expect, test } from "bun:test";
import { feeOn, GOODS, keepOf, usd } from "@/components/landing/goods";

describe("what a seller keeps on Starter", () => {
  test("a $29 kit leaves $26.97 after 7%", () => {
    expect(feeOn(GOODS.box.price)).toBe(203);
    expect(usd(keepOf(GOODS.box.price))).toBe("$26.97");
  });

  test("whole dollars drop their cents only when asked to", () => {
    expect(usd(2900)).toBe("$29.00");
    expect(usd(2900, true)).toBe("$29");
    expect(usd(2697, true)).toBe("$26.97");
  });
});
