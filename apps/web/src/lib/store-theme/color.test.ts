import { describe, expect, test } from "bun:test";
import {
  composite,
  contrastRatio,
  ensureContrast,
  formatRatio,
  fromOklch,
  mixHex,
  normalizeHex,
  parseCssColor,
  parseCssColorAlpha,
  parseHex,
  shiftLightness,
  toHex,
  toOklch,
} from "./color";

describe("parsing", () => {
  test("reads short and long hex, with or without #", () => {
    expect(parseHex("#fff")).toEqual({ r: 255, g: 255, b: 255 });
    expect(parseHex("6D28D9")).toEqual({ r: 109, g: 40, b: 217 });
    expect(normalizeHex("#ABC")).toBe("#aabbcc");
  });

  test("rejects anything else", () => {
    expect(parseHex("violet")).toBeNull();
    expect(parseHex("#12345")).toBeNull();
    expect(parseHex("#6d28d9; color: red")).toBeNull();
    expect(normalizeHex("")).toBeNull();
  });

  test("reads computed colours and skips transparent ones", () => {
    expect(parseCssColor("rgb(25, 25, 24)")).toEqual({ r: 25, g: 25, b: 24 });
    expect(parseCssColor("rgba(25, 25, 24, 1)")).toEqual({
      r: 25,
      g: 25,
      b: 24,
    });
    expect(parseCssColor("rgba(109, 40, 217, 0.12)")).toBeNull();
    expect(parseCssColor("color(srgb 1 1 1)")).toEqual({
      r: 255,
      g: 255,
      b: 255,
    });
    expect(parseCssColor("oklab(0.5 0.1 0.1)")).toBeNull();
  });

  test("keeps alpha and paints it over a ground", () => {
    const tint = parseCssColorAlpha("rgba(0, 0, 0, 0.5)");
    expect(tint?.alpha).toBe(0.5);
    if (!tint) {
      throw new Error("tint");
    }
    expect(toHex(composite(tint, { r: 255, g: 255, b: 255 }))).toBe("#808080");
  });
});

describe("contrast", () => {
  test("matches the WCAG reference values", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrastRatio("#ffffff", "#ffffff")).toBeCloseTo(1, 5);
    // #767676 is the classic lightest gray that passes AA on white.
    expect(contrastRatio("#767676", "#ffffff")).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio("#777777", "#ffffff")).toBeLessThan(4.5);
  });

  test("formats ratios rounded down", () => {
    expect(formatRatio(4.4999)).toBe("4.49:1");
    expect(formatRatio(21)).toBe("21.00:1");
  });
});

describe("OKLCH", () => {
  test("round-trips sRGB colours", () => {
    for (const hex of ["#6d28d9", "#e4572e", "#0e8a7d", "#ffd400", "#191918"]) {
      const rgb = parseHex(hex);
      if (!rgb) {
        throw new Error(hex);
      }
      expect(toHex(fromOklch(toOklch(rgb)))).toBe(hex);
    }
  });

  test("keeps hue when moving lightness", () => {
    const start = toOklch(parseHex("#e4572e") ?? { r: 0, g: 0, b: 0 });
    const darker = toOklch(
      parseHex(shiftLightness("#e4572e", -0.1)) ?? { r: 0, g: 0, b: 0 }
    );
    expect(darker.l).toBeLessThan(start.l);
    expect(Math.abs(darker.h - start.h)).toBeLessThan(3);
  });
});

describe("ensureContrast", () => {
  test("leaves a passing colour alone", () => {
    expect(ensureContrast("#6d28d9", "#ffffff", 4.5, "darker")).toBe("#6d28d9");
  });

  test("darkens just enough", () => {
    const out = ensureContrast("#ff9f1c", "#ffffff", 4.5, "darker");
    expect(contrastRatio(out, "#ffffff")).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(out, "#ffffff")).toBeLessThan(4.8);
  });

  test("lightens on dark grounds", () => {
    const out = ensureContrast("#3b1f8f", "#121211", 4.5, "lighter");
    expect(contrastRatio(out, "#121211")).toBeGreaterThanOrEqual(4.5);
  });

  test("mixes in sRGB", () => {
    expect(mixHex("#000000", "#ffffff", 0.5)).toBe("#808080");
    expect(mixHex("#6d28d9", "#ffffff", 1)).toBe("#6d28d9");
  });
});
