import { describe, expect, test } from "bun:test";
import {
  changeRatio,
  formatChartDate,
  formatChartDelta,
  formatChartValue,
} from "./format";

describe("formatChartValue", () => {
  test("axes get compact money", () => {
    expect(formatChartValue(1250, "axis")).toBe("$1.3K");
    expect(formatChartValue(0, "axis")).toBe("$0");
    expect(formatChartValue(2_400_000, "axis")).toBe("$2.4M");
  });

  test("small compact money has no trailing zero on any runtime", () => {
    expect(formatChartValue(40, "axis")).toBe("$40");
  });

  test("tooltips get full money with cents", () => {
    expect(formatChartValue(338, "full")).toBe("$338.00");
    expect(formatChartValue(1234.5)).toBe("$1,234.50");
    expect(formatChartValue(0.1 + 0.2)).toBe("$0.30");
  });

  test("counts have no currency", () => {
    expect(formatChartValue(12_480, "full", "count")).toBe("12,480");
    expect(formatChartValue(12_480, "axis", "count")).toBe("12.5K");
  });

  test("a missing value is an em dash, not zero", () => {
    expect(formatChartValue(null)).toBe("—");
    expect(formatChartValue(undefined, "axis")).toBe("—");
    expect(formatChartValue(Number.NaN)).toBe("—");
  });
});

describe("formatChartValue in naira", () => {
  test("axes and tooltips use the chart's currency", () => {
    expect(formatChartValue(15_000, "axis", "money", "NGN")).toBe("₦15K");
    expect(formatChartValue(15_000, "full", "money", "NGN")).toBe("₦15,000");
  });
});

describe("changeRatio and formatChartDelta", () => {
  test("needs a base", () => {
    expect(changeRatio(10, 0)).toBeNull();
    expect(changeRatio(null, 5)).toBeNull();
    expect(changeRatio(10, null)).toBeNull();
  });

  test("always signs a change", () => {
    expect(formatChartDelta(changeRatio(108.2, 100))).toBe("+8.2%");
    expect(formatChartDelta(changeRatio(95, 100))).toBe("-5%");
  });

  test("never reads -0%", () => {
    expect(formatChartDelta(-0.0001)).toBe("0%");
    expect(formatChartDelta(0)).toBe("0%");
  });

  test("an unknown change is an em dash", () => {
    expect(formatChartDelta(null)).toBe("—");
  });
});

describe("formatChartDate", () => {
  test("writes the month as a word", () => {
    expect(formatChartDate(new Date(2026, 11, 6))).toBe("Dec 6");
    expect(formatChartDate(new Date(2026, 0, 31).getTime())).toBe("Jan 31");
  });
});
