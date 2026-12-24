import { describe, expect, test } from "bun:test";
import { BELT_STEPS, beltAt, PLACES } from "@/components/landing/belt-motion";

describe("beltAt", () => {
  test("starts as a file and ends in the crate", () => {
    expect(beltAt(0)).toMatchObject({ lift: 0, made: false, x: 0 });
    const end = beltAt(BELT_STEPS);
    expect(end).toMatchObject({ made: true, priced: true, x: PLACES.crate });
    expect(end.lift).toBeCloseTo(0);
  });

  test("only ever moves forward", () => {
    let last = -1;
    for (let at = 0; at <= BELT_STEPS; at += 0.01) {
      const { x } = beltAt(at);
      expect(x).toBeGreaterThanOrEqual(last);
      last = x;
    }
  });

  test("gets its price while the stamp is on it", () => {
    let was = false;
    for (let at = 1; at <= 2; at += 0.001) {
      const { priced, stamp } = beltAt(at);
      if (priced && !was) {
        expect(stamp).toBeGreaterThan(0.95);
      }
      was = priced;
    }
    expect(beltAt(2).stamp).toBeCloseTo(0);
  });

  test("is on the phone’s page when the phone is in the middle", () => {
    expect(beltAt(3).x).toBe(PLACES.phone);
    expect(beltAt(3).lift).toBeGreaterThan(1);
  });
});
