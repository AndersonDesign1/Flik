import { describe, expect, test } from "bun:test";
import {
  LEVELS,
  levelAfter,
  levelFor,
  monthOf,
} from "@/components/landing/pricing-levels";

describe("a month of sales", () => {
  test("takes the fee from every sale and nothing else", () => {
    const month = monthOf(2900, 20);
    expect(month.level.id).toBe("first");
    expect(month).toMatchObject({ fee: 6800, keep: 51_200, sales: 58_000 });
  });

  test("costs less per sale as the store grows", () => {
    expect(monthOf(2900, 60)).toMatchObject({ fee: 18_660, sales: 174_000 });
    expect(monthOf(2900, 200)).toMatchObject({ fee: 56_400, sales: 580_000 });
  });
});

describe("levels", () => {
  test("each sample month lands on its own level", () => {
    for (const level of LEVELS) {
      const { count, dollars } = level.sample;
      expect(monthOf(dollars * 100, count).level).toBe(level);
    }
  });

  test("change at $1,000 and $5,000", () => {
    expect(levelFor(99_900).id).toBe("first");
    expect(levelFor(100_000).id).toBe("growing");
    expect(levelFor(500_000).id).toBe("busy");
    expect(levelAfter(levelFor(0))?.id).toBe("growing");
    expect(levelAfter(levelFor(500_000))).toBeUndefined();
  });
});
