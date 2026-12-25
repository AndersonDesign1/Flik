import { expect, test } from "bun:test";
import { lookedAt, peopleLine } from "./looked-at";
import type { Visitor } from "./use-live-store";

const person = (id: string, name?: string) =>
  ({
    id,
    product: name ? { category: "design", id: name, name } : null,
    since: 0,
    stage: "looking",
  }) as unknown as Visitor;

test("lookedAt counts people per product, most first, and skips the rest", () => {
  const products = lookedAt([
    person("a", "Kit"),
    person("b"),
    person("c", "Brushes"),
    person("d", "Kit"),
  ]);
  expect(products.map(({ name, people }) => [name, people])).toEqual([
    ["Kit", 2],
    ["Brushes", 1],
  ]);
});

test("peopleLine reads right for none, one and many", () => {
  expect(peopleLine(0)).toBe("Nobody’s in your store right now");
  expect(peopleLine(1)).toBe("1 person in your store now");
  expect(peopleLine(12)).toBe("12 people in your store now");
});
