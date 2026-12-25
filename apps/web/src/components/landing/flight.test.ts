import { expect, test } from "bun:test";
import { fly } from "@/components/landing/flight";

const START = { size: 1, turn: -10, x: 0, y: 0 };
const END = { size: 0.4, turn: 20, x: 60, y: 30 };

test("a throw starts and ends exactly where it should", () => {
  expect(fly(0, [0.2, 0.8], [START, END], 20)).toEqual(START);
  const { x, y } = fly(1, [0.2, 0.8], [START, END], 20);
  expect(x).toBeCloseTo(60);
  expect(y).toBeCloseTo(30);
});

test("a throw rises above the straight line on the way", () => {
  expect(fly(0.5, [0.2, 0.8], [START, END], 20).y).toBeCloseTo(-5);
});
