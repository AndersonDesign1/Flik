import { describe, expect, test } from "bun:test";
import { describeReadout, readout } from "./readout";

const datum = { key: "2026-12-06", label: "Dec 6", value: 338 };

describe("readout", () => {
  test("gives the value, last period and a signed change", () => {
    const r = readout(datum, { kind: "money", previous: 300 });
    expect(r).toEqual({
      change: "+12.7%",
      changeUp: true,
      compare: "$300.00",
      label: "Dec 6",
      note: null,
      value: "$338.00",
    });
    expect(describeReadout(r)).toBe("Dec 6: $338.00, vs $300.00 (+12.7%)");
  });

  test("leaves out the comparison without a last period", () => {
    const r = readout(datum, { kind: "money", note: "So far today" });
    expect(r.compare).toBeNull();
    expect(describeReadout(r)).toBe("Dec 6: $338.00, so far today");
  });

  test("a flat change has no direction", () => {
    expect(
      readout(datum, { kind: "money", previous: 338 }).changeUp
    ).toBeNull();
  });
});
