import { describe, expect, test } from "bun:test";
import { tooltipLeft } from "./chart-tooltip";

describe("tooltipLeft", () => {
  test("sits right of the guide when there is room", () => {
    expect(
      tooltipLeft({
        boxWidth: 168,
        plotLeft: 48,
        plotRight: 588,
        side: "right",
        x: 100,
      })
    ).toBe(112);
  });

  test("never starts before the plot on a narrow chart", () => {
    expect(
      tooltipLeft({
        boxWidth: 168,
        plotLeft: 48,
        plotRight: 288,
        side: "left",
        x: 120,
      })
    ).toBe(48);
  });

  test("never runs past the right edge", () => {
    expect(
      tooltipLeft({
        boxWidth: 168,
        plotLeft: 48,
        plotRight: 288,
        side: "right",
        x: 200,
      })
    ).toBe(120);
  });

  test("pins to the left edge when the box is wider than the plot", () => {
    expect(
      tooltipLeft({
        boxWidth: 400,
        plotLeft: 48,
        plotRight: 288,
        side: "right",
        x: 200,
      })
    ).toBe(48);
  });
});
