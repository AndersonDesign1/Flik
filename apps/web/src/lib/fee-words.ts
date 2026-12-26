import { FEE_FIXED_MINOR, FEE_LEVELS } from "../../convex/lib/fees";

const [first, second, third] = FEE_LEVELS;
const dollars = (cents: number) => `$${(cents / 100).toLocaleString("en-US")}`;

/** The fee in words, from the numbers checkout charges. */
export const FEE_WORDS = {
  /** "10% + $0.50" */
  first: `${first.percent}% + $${(FEE_FIXED_MINOR / 100).toFixed(2)}`,
  /** "9%" from "$1,000" */
  second: { from: dollars(second.from), percent: `${second.percent}%` },
  /** "8%" from "$5,000" */
  third: { from: dollars(third.from), percent: `${third.percent}%` },
};
