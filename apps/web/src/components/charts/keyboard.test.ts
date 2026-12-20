import { describe, expect, test } from "bun:test";
import { keyTarget } from "./keyboard";

describe("keyTarget", () => {
  const defined = [0, 1, 3, 4];

  test("arrows step over gaps", () => {
    expect(keyTarget("ArrowRight", 1, defined)).toBe(3);
    expect(keyTarget("ArrowLeft", 3, defined)).toBe(1);
  });

  test("stops at the ends", () => {
    expect(keyTarget("ArrowLeft", 0, defined)).toBe(0);
    expect(keyTarget("ArrowRight", 4, defined)).toBe(4);
  });

  test("starts from the latest point", () => {
    expect(keyTarget("ArrowLeft", null, defined)).toBe(3);
  });

  test("Home, End and Escape", () => {
    expect(keyTarget("Home", 3, defined)).toBe(0);
    expect(keyTarget("End", 0, defined)).toBe(4);
    expect(keyTarget("Escape", 3, defined)).toBeNull();
  });

  test("ignores other keys and empty charts", () => {
    expect(keyTarget("a", 3, defined)).toBeUndefined();
    expect(keyTarget("Home", null, [])).toBeUndefined();
  });
});
