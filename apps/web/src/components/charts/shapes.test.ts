import { describe, expect, test } from "bun:test";
import { barPath, barTop, ZERO_STUB } from "./shapes";

describe("barPath", () => {
  test("rounds the top corners and keeps a square base", () => {
    expect(barPath(10, 20, 12, 100)).toBe(
      "M10,100V24Q10,20 14,20H18Q22,20 22,24V100Z"
    );
  });

  test("uses the same commands at zero height", () => {
    const zero = barPath(0, 100, 12, 100);
    const tall = barPath(0, 10, 12, 100);
    const commands = (d: string) => d.replace(/[\d.,\s-]/gu, "");
    expect(commands(zero)).toBe(commands(tall));
  });
});

describe("barTop", () => {
  test("keeps a stub for days with no sales", () => {
    expect(barTop(100, 100)).toBe(100 - ZERO_STUB);
    expect(barTop(40, 100)).toBe(40);
  });
});
