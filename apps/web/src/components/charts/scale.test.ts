import { describe, expect, test } from "bun:test";
import {
  holdYScale,
  nearestIndex,
  niceStep,
  niceYScale,
  summarize,
  xLabelIndices,
} from "./scale";

describe("niceStep", () => {
  test("rounds up to 1, 2, 2.5 or 5 times a power of ten", () => {
    expect(niceStep(0.8)).toBe(1);
    expect(niceStep(1)).toBe(1);
    expect(niceStep(1.3)).toBe(2);
    expect(niceStep(2.2)).toBe(2.5);
    expect(niceStep(3)).toBe(5);
    expect(niceStep(7)).toBe(10);
    expect(niceStep(180)).toBe(200);
    expect(niceStep(2400)).toBe(2500);
  });

  test("falls back to 1 for nothing", () => {
    expect(niceStep(0)).toBe(1);
    expect(niceStep(Number.NaN)).toBe(1);
  });
});

describe("niceYScale", () => {
  test("starts at zero with at most two steps above it", () => {
    const spec = niceYScale(338);
    expect(spec.ticks[0]).toBe(0);
    expect(spec.ticks.length).toBeLessThanOrEqual(3);
    expect(spec.max).toBeGreaterThanOrEqual(338);
    expect(spec).toEqual({ max: 400, step: 200, ticks: [0, 200, 400] });
  });

  test("leaves headroom so the peak never touches the top", () => {
    expect(niceYScale(400).max).toBeGreaterThan(400);
  });

  test("an empty chart still has a domain", () => {
    expect(niceYScale(0)).toEqual({ max: 1, step: 1, ticks: [0, 1] });
  });

  test("small and fractional values stay on nice steps", () => {
    expect(niceYScale(0.7).ticks).toEqual([0, 0.25, 0.5, 0.75]);
  });

  test("a small peak doesn't leave half the chart empty", () => {
    expect(niceYScale(10)).toEqual({ max: 15, step: 5, ticks: [0, 5, 10, 15] });
  });
});

describe("holdYScale", () => {
  const current = niceYScale(338);

  test("holds while new data fits and fills most of it", () => {
    expect(holdYScale(300, current)).toBe(current);
  });

  test("rescales when data outgrows it or shrinks well below it", () => {
    expect(holdYScale(900, current).max).toBeGreaterThan(400);
    expect(holdYScale(40, current).max).toBeLessThan(400);
  });

  test("starts fresh without a current domain", () => {
    expect(holdYScale(338, null)).toEqual(current);
  });
});

describe("xLabelIndices", () => {
  test("keeps every label when they fit", () => {
    expect(xLabelIndices(5, 400)).toEqual([0, 1, 2, 3, 4]);
  });

  test("spaces labels and always keeps the first and last", () => {
    const indices = xLabelIndices(30, 320, 64);
    expect(indices[0]).toBe(0);
    expect(indices.at(-1)).toBe(29);
    const spacing = 320 / 29;
    for (let i = 1; i < indices.length; i += 1) {
      expect((indices[i] - indices[i - 1]) * spacing).toBeGreaterThanOrEqual(
        64
      );
    }
  });

  test("leaves room beside labels that hug the edges", () => {
    // 30 days across 645px: the label 3 days in would crowd the first one.
    const width = 645;
    const indices = xLabelIndices(30, width, 64, 22);
    const spacing = width / 29;
    expect(indices[0]).toBe(0);
    expect(indices.at(-1)).toBe(29);
    expect(indices[1] * spacing).toBeGreaterThanOrEqual(86);
    expect((29 - (indices.at(-2) ?? 0)) * spacing).toBeGreaterThanOrEqual(86);
  });

  test("handles nothing and one point", () => {
    expect(xLabelIndices(0, 300)).toEqual([]);
    expect(xLabelIndices(1, 300)).toEqual([0]);
  });

  test("keeps a label that sits exactly one gap from the first", () => {
    expect(xLabelIndices(148, 192, 64).slice(0, 2)).toEqual([0, 49]);
  });

  test("keeps clearing labels until the last one has room", () => {
    const width = 768;
    const indices = xLabelIndices(90, width, 64, 22);
    const beforeLast = indices.at(-2) ?? 0;
    expect(((89 - beforeLast) * width) / 89).toBeGreaterThanOrEqual(86);
    expect(indices.at(-1)).toBe(89);
  });
});

describe("nearestIndex", () => {
  const xs = [0, 50, 100, 150];

  test("snaps to the nearest point", () => {
    expect(nearestIndex(xs, 20)).toBe(0);
    expect(nearestIndex(xs, 30)).toBe(1);
    expect(nearestIndex(xs, 149)).toBe(3);
  });

  test("ignores a pointer more than 40px from any point", () => {
    expect(nearestIndex([0, 200], 100)).toBe(-1);
    expect(nearestIndex(xs, 195)).toBe(-1);
    expect(nearestIndex(xs, 190)).toBe(3);
  });

  test("works outside the ends and with no points", () => {
    expect(nearestIndex(xs, -30)).toBe(0);
    expect(nearestIndex([], 10)).toBe(-1);
  });
});

describe("summarize", () => {
  test("finds peak, low and average, skipping gaps", () => {
    expect(summarize([10, null, 30, 20])).toEqual({
      average: 20,
      count: 3,
      low: 0,
      peak: 2,
    });
  });

  test("is null with no values", () => {
    expect(summarize([null, null])).toBeNull();
    expect(summarize([])).toBeNull();
  });
});
