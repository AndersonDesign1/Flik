import { expect, test } from "bun:test";
import { outOf } from "./today-steps";

test("outOf says how many visits it takes", () => {
  expect(outOf(31, 214)).toBe("1 in 7 visits");
  expect(outOf(3, 3)).toBe("Nearly every visit");
  expect(outOf(0, 40)).toBe("None yet");
  expect(outOf(2, 0)).toBe("None yet");
});
