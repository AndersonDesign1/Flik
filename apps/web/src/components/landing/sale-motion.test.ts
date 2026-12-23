import { describe, expect, test } from "bun:test";
import {
  closedAt,
  flightAt,
  printedAt,
  restAt,
  TALL,
} from "@/components/landing/sale-motion";

const SLOT = { scale: 0.8, x: 2.4, y: -1.1 };

describe("flightAt", () => {
  test("starts on the deck and ends inside the printer", () => {
    expect(flightAt(0, SLOT)).toMatchObject({ ...restAt(0), taken: 0 });
    const end = flightAt(1, SLOT);
    expect(end.taken).toBe(1);
    expect(end.x).toBe(SLOT.x);
  });

  test("never jumps, wherever the scroll stops", () => {
    let last = flightAt(0, SLOT);
    for (let u = 0.001; u <= 1; u += 0.001) {
      const now = flightAt(u, SLOT);
      expect(Math.hypot(now.x - last.x, now.y - last.y)).toBeLessThan(0.05);
      expect(Math.abs(now.r - last.r)).toBeLessThan(0.6);
      last = now;
    }
  });

  test("its top edge is at the slot when the printer takes it", () => {
    const { scale, y } = flightAt(0.6, SLOT);
    expect(y + (TALL - TALL * scale) / 2).toBeCloseTo(SLOT.y);
  });
});

test("the deck closes up smoothly from one place to the next", () => {
  expect(restAt(1.0001).x).toBeCloseTo(restAt(1).x, 3);
  expect(restAt(1 - closedAt(1))).toEqual(restAt(0));
});

test("paper only comes once the card is most of the way in", () => {
  expect(printedAt(0.6)).toBe(0);
  expect(printedAt(1)).toBe(1);
});
