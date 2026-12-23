import { describe, expect, test } from "bun:test";
import {
  decide,
  glide,
  rubber,
  speedOf,
} from "@/components/landing/sale-motion";

describe("the flicked card", () => {
  test("starts at the finger’s position and speed and ends in the slot", () => {
    const step = 1e-5;
    expect(glide(2, 9, 5, -4, 0)).toBe(2);
    expect(glide(2, 9, 5, -4, 1)).toBe(5);
    expect((glide(2, 9, 5, -4, step) - 2) / step).toBeCloseTo(9, 2);
    expect((5 - glide(2, 9, 5, -4, 1 - step)) / step).toBeCloseTo(-4, 2);
  });

  test("a short fast flick sells, a slow short pull goes home", () => {
    expect(decide(0.08, 4)).toBe("sell");
    expect(decide(0.5, 0)).toBe("sell");
    expect(decide(0.2, 0)).toBe("home");
    // Pulled far out, then thrown back towards the deck.
    expect(decide(0.5, -3)).toBe("home");
  });

  test("the other way resists, and only a real push goes to the next card", () => {
    expect(rubber(1, 0.6)).toBeLessThan(0.6);
    expect(rubber(0.01, 0.6)).toBeCloseTo(0.006, 3);
    expect(decide(-0.3, 0)).toBe("home");
    expect(decide(-0.3, -3)).toBe("next");
  });

  test("speed forgets everything but the last tenth of a second", () => {
    const samples = [
      { t: 0, x: 0, y: 0 },
      { t: 500, x: 300, y: 0 },
      { t: 550, x: 350, y: -10 },
    ];
    expect(speedOf(samples, 550)).toEqual({ x: 1000, y: -200 });
    // Held still before letting go: no throw.
    expect(speedOf(samples, 900)).toEqual({ x: 0, y: 0 });
  });
});
