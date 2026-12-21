import { describe, expect, test } from "bun:test";
import { orderTitle } from "./order-row";

describe("orderTitle", () => {
  test("names a one-item order by its product", () => {
    expect(orderTitle([{ name: "Planner", productId: "p1" }])).toBe("Planner");
  });

  test("counts the rest of a bigger order", () => {
    expect(
      orderTitle([
        { name: "Planner", productId: "p1" },
        { name: "Icons", productId: "p2" },
        { name: "Fonts", productId: "p3" },
      ])
    ).toBe("Planner and 2 more");
  });

  test("falls back when an order has no items", () => {
    expect(orderTitle([])).toBe("Order");
  });
});
