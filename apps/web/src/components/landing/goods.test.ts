import { describe, expect, test } from "bun:test";
import { feeOn, GOODS, keepOf, usd } from "@/components/landing/goods";
import { playTime } from "@/components/landing/motion";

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

describe("how long a scene takes to catch up with the reader", () => {
  test("the next beat plays at its own pace", () => {
    expect(playTime(1, 2.4, true)).toBeCloseTo(1.4);
  });

  test("skipped beats still play, inside a second and a half or so", () => {
    expect(playTime(0, 8, false)).toBe(1.6);
  });

  test("scrolling back rewinds quickly", () => {
    expect(playTime(8, 0, false)).toBe(0.6);
  });
});
