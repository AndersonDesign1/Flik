import { expect, test } from "bun:test";
import { createLatest } from "./latest";

test("only the newest request counts, whatever order answers arrive in", () => {
  const latest = createLatest();
  const first = latest.next();
  expect(first()).toBe(true);
  const second = latest.next();
  expect(second()).toBe(true);
  expect(first()).toBe(false);
});
