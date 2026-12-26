import { priceNgnProblem, priceProblem } from "../../convex/lib/fees";

/**
 * Checks the price fields of the product forms before saving. A blank price
 * is a mistake, not a free product: free has to be an explicit 0.
 */
export type PriceCheck =
  | { ok: true; price: number; priceNgn?: number; compareAtPrice?: number }
  | {
      ok: false;
      field: "price" | "priceNgn" | "compareAtPrice";
      message: string;
    };

const NUMBER = /^\d+(?:\.\d{1,2})?$/u;

/** The number in a money field, or null if it isn't an amount. */
export function readAmount(raw: string): number | null {
  const value = raw.trim().replace(/,/gu, "");
  return NUMBER.test(value) ? Number(value) : null;
}

export function checkPrices(
  priceInput: string,
  compareInput: string,
  priceNgnInput = ""
): PriceCheck {
  if (!priceInput.trim()) {
    return {
      ok: false,
      field: "price",
      message: "Add a price. Enter 0 to give it away for free.",
    };
  }
  const price = readAmount(priceInput);
  if (price === null) {
    return {
      ok: false,
      field: "price",
      message: "The price needs to be a number, like 12 or 12.50.",
    };
  }
  const problemInDollars = priceProblem(price);
  if (problemInDollars) {
    return { ok: false, field: "price", message: problemInDollars };
  }
  // A free product is free in naira too, so a price left there is dropped.
  let priceNgn: number | undefined;
  if (price > 0 && priceNgnInput.trim()) {
    const naira = readAmount(priceNgnInput);
    const problem =
      naira === null
        ? "The naira price needs to be a number, like 15000."
        : priceNgnProblem(price, naira);
    if (naira === null || problem) {
      return { ok: false, field: "priceNgn", message: problem ?? "" };
    }
    priceNgn = naira;
  }
  if (!compareInput.trim()) {
    return { ok: true, price, priceNgn };
  }
  const compareAtPrice = readAmount(compareInput);
  if (compareAtPrice === null) {
    return {
      ok: false,
      field: "compareAtPrice",
      message: "The “was” price needs to be a number, like 20 or 19.99.",
    };
  }
  if (compareAtPrice > 0 && compareAtPrice < price) {
    return {
      ok: false,
      field: "compareAtPrice",
      message: "The “was” price needs to be at least the price.",
    };
  }
  return { ok: true, price, priceNgn, compareAtPrice };
}
