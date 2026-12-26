import type { Currency } from "../../convex/lib/fees";
import { feesFor, tallyOf } from "../../convex/lib/fees";
import { formatPriceMinor } from "./money";

/** A round amount, like "$1,000". The fee itself always keeps its cents. */
const round = (minor: number, currency: Currency) =>
  formatPriceMinor(minor, currency).replace(".00", "");

function wordsFor(currency: Currency) {
  const { fixedFromMinor, fixedMinor, levels } = feesFor(currency);
  const [first, ...later] = levels;
  return {
    /** When it drops: "9% from $1,000 and 8% from $5,000". */
    drops: later
      .map(
        ({ from, percent }) =>
          `${percent}% from ${round(from, tallyOf(currency))}`
      )
      .join(" and "),
    /** What a new store pays on each sale: "10% + $0.50". */
    first: fixedMinor
      ? `${first.percent}% + ${formatPriceMinor(fixedMinor, currency)}`
      : `${first.percent}%`,
    /** Smaller sales pay the percentage only: "just 5% under ₦2,500". */
    small: `just ${first.percent}% under ${round(fixedFromMinor, currency)}`,
  };
}

/** The fee in words, from the numbers checkout charges. */
export const FEE_WORDS = {
  /** The same in every mobile money currency. */
  MOBILE: wordsFor("KES"),
  NGN: wordsFor("NGN"),
  USD: wordsFor("USD"),
};
