import { describe, expect, test } from "bun:test";
import { summaryText } from "./chart-summary";

describe("summaryText", () => {
  test("days read 'on', months read 'in'", () => {
    expect(summaryText([4, 10], ["Dec 18", "Dec 19"])).toBe(
      "Peak $10.00 on Dec 19, low $4.00 on Dec 18, average $7.00."
    );
    expect(summaryText([4, 10], ["Nov", "Dec"])).toBe(
      "Peak $10.00 in Dec, low $4.00 in Nov, average $7.00."
    );
  });

  test("a low of zero is left out", () => {
    expect(summaryText([0, 0, 10], ["Oct", "Nov", "Dec"])).toBe(
      "Peak $10.00 in Dec, average $3.33."
    );
  });
});
