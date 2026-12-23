import { describe, expect, test } from "bun:test";
import { settleAt } from "@/components/landing/settle";

const down = {
  edges: [0, 800, 1600, 4000],
  forward: true,
  travel: 100,
  view: 800,
};
const up = { ...down, forward: false };

describe("settleAt", () => {
  test("rests where a screen already fills the window", () => {
    expect(settleAt({ ...down, y: 800 })).toBeNull();
  });

  test("leaves a reader alone inside a section taller than the window", () => {
    expect(settleAt({ ...down, y: 2300 })).toBeNull();
  });

  test("finishes the move in the direction it was going", () => {
    expect(settleAt({ ...down, y: 250 })).toBe(800);
    expect(settleAt({ ...up, y: 550 })).toBe(0);
  });

  test("leaves a nudge where it is", () => {
    expect(settleAt({ ...down, y: 100 })).toBeNull();
    expect(settleAt({ ...up, y: 700 })).toBeNull();
  });

  test("lines up a near miss after a long move", () => {
    expect(settleAt({ ...down, travel: 880, y: 880 })).toBe(800);
    expect(settleAt({ ...up, travel: 860, y: 740 })).toBe(800);
  });

  test("goes back into a tall section by its foot", () => {
    expect(settleAt({ ...up, y: 3700 })).toBe(3200);
  });

  test("keeps to the top of a screen when the window grows past it", () => {
    const phone = { ...down, view: 880 };
    expect(settleAt({ ...phone, y: 800 })).toBeNull();
    expect(settleAt({ ...phone, travel: 900, y: 840 })).toBe(800);
  });
});
