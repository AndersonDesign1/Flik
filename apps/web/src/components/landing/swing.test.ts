import { describe, expect, test } from "bun:test";
import { swing } from "@/components/landing/swing";

describe("swing", () => {
  test("hangs straight before, after and at both ends", () => {
    for (const at of [0, 0.1, 0.5, 1]) {
      expect(swing(at, 0.1, 0.5, 8)).toBeCloseTo(0);
    }
  });

  test("never swings further than asked, and settles", () => {
    const turns = Array.from({ length: 101 }, (_, n) =>
      Math.abs(swing(n / 100, 0, 1, 8))
    );
    expect(Math.max(...turns)).toBeLessThanOrEqual(8);
    expect(Math.max(...turns.slice(67))).toBeLessThan(
      Math.max(...turns.slice(0, 34))
    );
  });
});
