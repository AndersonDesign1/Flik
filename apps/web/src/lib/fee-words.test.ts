import { expect, test } from "bun:test";
import { FEE_WORDS } from "@/lib/fee-words";

test("the fee reads the way the site says it", () => {
  expect(FEE_WORDS).toEqual({
    first: "10% + $0.50",
    second: { from: "$1,000", percent: "9%" },
    third: { from: "$5,000", percent: "8%" },
  });
});
