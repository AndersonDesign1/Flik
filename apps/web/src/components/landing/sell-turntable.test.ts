import { describe, expect, test } from "bun:test";
import { createTurntable } from "@/components/landing/sell-turntable";

const run = (table: ReturnType<typeof createTurntable>, ms: number) => {
  let biggest = 0;
  for (let t = 0; t < ms; t += 8) {
    const { angle, shown } = table;
    table.advance(8);
    if (table.shown === shown) {
      biggest = Math.max(biggest, Math.abs(table.angle - angle));
    }
  }
  return biggest;
};

describe("the product on the shelf", () => {
  test("changes when edge-on and ends facing you", () => {
    const table = createTurntable("box");
    const { edge, rest } = table.pick("cass");
    expect(edge + rest).toBeLessThan(950);
    run(table, edge - 16);
    expect(table.shown).toBe("box");
    run(table, 32);
    expect(table.shown).toBe("cass");
    run(table, rest);
    expect(table.angle).toBe(0);
    expect(table.advance(16)).toBe(false);
  });

  test("goes on without a jump when picked again and again", () => {
    const table = createTurntable("box");
    let biggest = 0;
    for (const id of ["can", "font", "book", "cass", "box", "font"] as const) {
      table.pick(id);
      biggest = Math.max(biggest, run(table, 90));
    }
    biggest = Math.max(biggest, run(table, 1500));
    expect(biggest).toBeLessThan(6);
    expect(table.shown).toBe("font");
    expect(table.angle).toBe(0);
  });

  test("turns back when the first product is picked before the change", () => {
    const table = createTurntable("box");
    table.pick("font");
    run(table, 120);
    table.pick("box");
    run(table, 2000);
    expect(table.shown).toBe("box");
    expect(table.angle).toBe(0);
  });

  test("comes home after a throw, from the speed of the hand", () => {
    const table = createTurntable("box");
    table.grab();
    table.drag(70);
    expect(table.angle).toBe(70);
    table.drop(1.2);
    table.advance(1);
    expect(table.angle).toBeGreaterThan(71);
    run(table, 3000);
    expect(table.angle).toBe(0);
  });

  test("turns further with every key press, settled or not", () => {
    const table = createTurntable("box");
    table.nudge(30);
    run(table, 3000);
    expect(table.angle).toBe(30);
    table.nudge(30);
    run(table, 3000);
    expect(table.angle).toBe(60);
    table.nudge(30);
    run(table, 40);
    table.nudge(-30);
    run(table, 3000);
    expect(table.angle).toBe(60);
    table.nudge(0);
    run(table, 3000);
    expect(table.angle).toBe(0);
  });
});
