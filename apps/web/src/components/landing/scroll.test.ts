import { describe, expect, test } from "bun:test";
import { ease, follow, held, restOf } from "@/components/landing/scroll";

describe("follow", () => {
  test("arrives without going past", () => {
    let spring = { speed: 0, value: 0 };
    let top = 0;
    for (let frame = 0; frame < 120; frame += 1) {
      spring = follow(spring, 1, 16, 16);
      top = Math.max(top, spring.value);
    }
    expect(spring.value).toBeCloseTo(1, 4);
    expect(top).toBeLessThanOrEqual(1);
  });

  test("is the same at any frame rate", () => {
    const start = { speed: 2, value: 0 };
    const once = follow(start, 1, 16, 32);
    const twice = follow(follow(start, 1, 16, 16), 1, 16, 16);
    expect(twice.value).toBeCloseTo(once.value, 10);
    expect(twice.speed).toBeCloseTo(once.speed, 10);
  });
});

describe("restOf", () => {
  test("finishes the step that has begun, the way it was going", () => {
    expect(restOf(1.3, true)).toBe(2);
    expect(restOf(1.7, false)).toBe(1);
  });

  test("a nudge doesn’t start a step", () => {
    expect(restOf(1.04, true)).toBe(1);
    expect(restOf(1.96, false)).toBe(2);
  });
});

test("ease holds outside its part of the step", () => {
  expect(ease(0.1, 0.2, 0.8)).toBe(0);
  expect(ease(0.5, 0.2, 0.8)).toBeCloseTo(0.5);
  expect(ease(0.9, 0.2, 0.8)).toBe(1);
});

test("held never goes faster than its pace", () => {
  let spring = { speed: 0, value: 0 };
  for (let frame = 0; frame < 30; frame += 1) {
    spring = held(spring, follow(spring, 1, 16, 16), 0.5, 16);
  }
  expect(spring.value).toBeLessThanOrEqual(0.24 + 1e-9);
  expect(spring.value).toBeGreaterThan(0.2);
});
