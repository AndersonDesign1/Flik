import { describe, expect, test } from "bun:test";
import type { PlotPoint } from "./morph";
import {
  alignPoints,
  interpolatePoints,
  mergeKeys,
  samePoints,
  sharesKeys,
} from "./morph";

/** Days `from` to `to` laid out across `width`, with y = the day number. */
function days(from: number, to: number, width = 100): PlotPoint[] {
  const count = to - from + 1;
  return Array.from({ length: count }, (_, i) => ({
    key: `d${from + i}`,
    x: count === 1 ? width / 2 : (i * width) / (count - 1),
    y: from + i,
  }));
}

describe("mergeKeys", () => {
  test("keeps the shared order and adds the rest where they belong", () => {
    expect(mergeKeys(["c", "d"], ["a", "b", "c", "d"])).toEqual([
      "a",
      "b",
      "c",
      "d",
    ]);
    expect(mergeKeys(["a", "b", "c"], ["b", "c", "d"])).toEqual([
      "a",
      "b",
      "c",
      "d",
    ]);
  });

  test("lists every key once", () => {
    expect(mergeKeys(["a", "b"], ["b", "a"])).toHaveLength(2);
    expect(mergeKeys([], ["x"])).toEqual(["x"]);
  });
});

describe("alignPoints", () => {
  test("matches points by key, not by index", () => {
    // 3 days zoomed out to 5: day 3 moves from the left edge to the middle.
    const aligned = alignPoints(days(3, 5), days(1, 5));
    const day3 = aligned.find((p) => p.key === "d3");
    expect(day3?.x0).toBe(0);
    expect(day3?.x1).toBe(50);
    expect(aligned.map((p) => p.key)).toEqual(["d1", "d2", "d3", "d4", "d5"]);
  });

  test("places arriving days off the edge on the old spacing", () => {
    const aligned = alignPoints(days(3, 5), days(1, 5));
    // Old spacing is 50px per day, so day 1 starts 100px left of day 3.
    expect(aligned[0].x0).toBe(-100);
    expect(aligned[1].x0).toBe(-50);
  });

  test("arriving and leaving points keep their value", () => {
    const aligned = alignPoints(days(1, 3), days(2, 4));
    const leaving = aligned.find((p) => p.key === "d1");
    const arriving = aligned.find((p) => p.key === "d4");
    expect(leaving?.inTarget).toBe(false);
    expect(leaving?.y1).toBe(leaving?.y0 ?? Number.NaN);
    expect(arriving?.y0).toBe(4);
  });

  test("bars grow from the baseline and shrink to it", () => {
    const aligned = alignPoints(days(1, 2), days(2, 3), { baseline: 0 });
    expect(aligned.find((p) => p.key === "d3")?.y0).toBe(0);
    expect(aligned.find((p) => p.key === "d1")?.y1).toBe(0);
  });

  test("a gap stays a gap", () => {
    const to: PlotPoint[] = [
      { key: "a", x: 0, y: 1 },
      { key: "b", x: 50, y: null },
      { key: "c", x: 100, y: 3 },
    ];
    const from: PlotPoint[] = [
      { key: "a", x: 0, y: 5 },
      { key: "b", x: 50, y: 5 },
      { key: "c", x: 100, y: 5 },
    ];
    const mid = interpolatePoints(alignPoints(from, to), 0.5);
    expect(mid[1].y).toBeNull();
    expect(mid[0].y).toBe(3);
  });
});

describe("interpolatePoints", () => {
  test("starts on screen and ends on the new layout", () => {
    const from = days(3, 5);
    const to = days(1, 5);
    const aligned = alignPoints(from, to);
    const start = interpolatePoints(aligned, 0).filter((p) =>
      from.some((f) => f.key === p.key)
    );
    expect(samePoints(start, from)).toBe(true);
    expect(samePoints(interpolatePoints(aligned, 1), to)).toBe(true);
  });

  test("moves x and y together", () => {
    const aligned = alignPoints(
      [{ key: "a", x: 0, y: 0 }],
      [{ key: "a", x: 100, y: 50 }]
    );
    expect(interpolatePoints(aligned, 0.5)).toEqual([
      { key: "a", x: 50, y: 25 },
    ]);
  });
});

describe("sharesKeys", () => {
  test("is false when nothing matches, so the chart crossfades", () => {
    expect(sharesKeys(days(1, 3), days(4, 6))).toBe(false);
    expect(sharesKeys(days(1, 3), days(3, 6))).toBe(true);
  });
});
