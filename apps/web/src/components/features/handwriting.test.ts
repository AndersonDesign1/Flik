import { describe, expect, test } from "bun:test";
import { write } from "./handwriting";

describe("write", () => {
  test("puts each character after the last", () => {
    const { strokes, width } = write("$12");
    expect(strokes.map(({ x }) => x)).toEqual([0, 0, 72, 122]);
    expect(width).toBe(194);
  });

  test("skips what it can't write, and is never empty", () => {
    expect(write("a")).toEqual({ strokes: [], width: 72 });
    expect(write("").width).toBe(1);
  });
});
