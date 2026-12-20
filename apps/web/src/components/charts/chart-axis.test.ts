import { describe, expect, test } from "bun:test";
import { clampLabelX } from "./chart-axis";

describe("clampLabelX", () => {
  test("leaves a label alone when it fits", () => {
    expect(clampLabelX(100, "Dec 9", 0, 300)).toBe(100);
  });

  test("pulls the last label in from the right edge", () => {
    const x = clampLabelX(295, "Dec 20", 0, 300);
    expect(x + (6 * 11 * 0.6) / 2).toBeLessThanOrEqual(300);
  });

  test("pushes the first label past the left edge", () => {
    const x = clampLabelX(50, "Dec 7", 48, 300);
    expect(x - (5 * 11 * 0.6) / 2).toBeGreaterThanOrEqual(48);
  });
});
