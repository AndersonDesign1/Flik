import { describe, expect, test } from "bun:test";
import type { Id } from "../../_generated/dataModel";
import { demoPeople, demoToday } from "./live";

const NOW = Date.UTC(2026, 11, 17, 12);
const PRODUCTS = ["a", "b", "c"].map((id) => ({ _id: id as Id<"products"> }));

describe("demoPeople", () => {
  test("the same moment always shows the same people", () => {
    expect(demoPeople(NOW, PRODUCTS)).toEqual(demoPeople(NOW, PRODUCTS));
    expect(demoPeople(NOW, [])).toEqual([]);
  });

  test("over ten minutes there are people at every stage", () => {
    const stages = new Set<string>();
    for (let at = 0; at < 600_000; at += 15_000) {
      const people = demoPeople(NOW + at, PRODUCTS);
      expect(people.length).toBeGreaterThan(5);
      for (const person of people) {
        stages.add(person.stage);
        expect(person.startedAt).toBeLessThanOrEqual(NOW + at);
      }
    }
    expect(stages).toEqual(new Set(["looking", "cart", "checkout"]));
  });
});

test("each step of the demo day is no bigger than the one before", () => {
  const day = demoToday(NOW, NOW - 9 * 3_600_000, 4);
  expect(day.visits).toBeGreaterThan(day.carts);
  expect(day.carts).toBeGreaterThan(day.checkouts);
  expect(day.checkouts).toBeGreaterThanOrEqual(4);
  const sum = day.sources.reduce((all, source) => all + source.visits, 0);
  expect(Math.abs(sum - day.visits)).toBeLessThanOrEqual(2);
});
