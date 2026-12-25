import { describe, expect, test } from "bun:test";
import type { Push } from "@/components/landing/gesture";
import { pushed, stopPast } from "@/components/landing/gesture";

/** Plays deltas `gap` ms apart. The page is near its stop after 0.8 s. */
function play(deltas: number[], gap = 16, push?: Push, start = 0) {
  let began = start - 2000;
  let count = 0;
  let last = push;
  let now = start;
  for (const delta of deltas) {
    now += gap;
    const since = now - began;
    const next = pushed(last, delta, now, {
      busy: since < 800,
      held: Math.max(0, since - 1000),
    });
    if (next !== last) {
      count += 1;
      began = now;
    }
    last = next;
  }
  return { count, now, push: last };
}

/** A flick on a trackpad: up to speed, then nearly two seconds of dying down. */
const flick = (top: number) => [
  top * 0.2,
  top * 0.6,
  top,
  ...Array.from({ length: 110 }, (_, i) => top * 0.96 ** i),
];

describe("pushed", () => {
  test("a flick is one push, however hard", () => {
    expect(play(flick(60)).count).toBe(1);
    expect(play(flick(400)).count).toBe(1);
  });

  test("a second flick counts while the first is still dying down", () => {
    const first = play(flick(200).slice(0, 60));
    expect(play(flick(200), 16, first.push, first.now).count).toBe(1);
  });

  test("a quick roll of a mouse wheel is one push", () => {
    expect(play([100, 100, 100, 100, 100, 100], 50).count).toBe(1);
  });

  test("a wheel that keeps turning goes on after a rest at each stop", () => {
    expect(play(new Array(60).fill(100), 50).count).toBe(2);
  });

  test("late events don’t pile up", () => {
    expect(play([100, 100, 100], 250).count).toBe(1);
  });

  test("turning round counts at once", () => {
    const down = play([100, 100]);
    expect(play([-100], 16, down.push, down.now).count).toBe(1);
  });
});

test("stopPast finds the next stop either way", () => {
  const stops = [0, 700, 1400];
  expect(stopPast(stops, 700, 1)).toBe(1400);
  expect(stopPast(stops, 700, -1)).toBe(0);
  expect(stopPast(stops, 900, -1)).toBe(700);
  expect(stopPast(stops, 1400, 1)).toBeUndefined();
});
