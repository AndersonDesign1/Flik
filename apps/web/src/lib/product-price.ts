import type { LocalCurrency } from "../../convex/lib/fees";
import {
  LOCAL_CURRENCIES,
  localPriceProblem,
  priceProblem,
  rulesFor,
} from "../../convex/lib/fees";
import type { Priced, Prices } from "../../convex/lib/prices";

/** What's typed in the price fields of other currencies. */
export type LocalInputs = Partial<Record<LocalCurrency, string>>;

/** A saved product's prices, ready to edit. */
export function localInputsOf({ priceNgn, prices }: Priced): LocalInputs {
  const inputs: LocalInputs = {};
  for (const currency of LOCAL_CURRENCIES) {
    const price = currency === "NGN" ? priceNgn : prices?.[currency];
    if (price !== undefined) {
      inputs[currency] = price.toString();
    }
  }
  return inputs;
}

/**
 * Checks the price fields of the product forms before saving. A blank price
 * is a mistake, not a free product: free has to be an explicit 0.
 */
export type PriceCheck =
  | {
      ok: true;
      price: number;
      priceNgn?: number;
      prices?: Prices;
      compareAtPrice?: number;
    }
  | {
      ok: false;
      field: "price" | "compareAtPrice" | LocalCurrency;
      message: string;
    };

const NUMBER = /^\d+(?:\.\d{1,2})?$/u;

/** The number in a money field, or null if it isn't an amount. */
export function readAmount(raw: string): number | null {
  const value = raw.trim().replace(/,/gu, "");
  return NUMBER.test(value) ? Number(value) : null;
}

/** The prices typed in other currencies, or the first one that's wrong. */
function checkLocalPrices(price: number, inputs: LocalInputs) {
  const prices: Prices = {};
  let priceNgn: number | undefined;
  for (const currency of LOCAL_CURRENCIES) {
    const input = inputs[currency]?.trim();
    if (!input) {
      continue;
    }
    const amount = readAmount(input);
    const problem =
      amount === null
        ? `The price in ${rulesFor(currency).name} needs to be a number, like 15000.`
        : localPriceProblem(price, amount, currency);
    if (amount === null || problem) {
      return { field: currency, message: problem ?? "", ok: false } as const;
    }
    if (currency === "NGN") {
      priceNgn = amount;
    } else {
      prices[currency] = amount;
    }
  }
  return {
    ok: true,
    priceNgn,
    prices: Object.keys(prices).length > 0 ? prices : undefined,
  } as const;
}

export function checkPrices(
  priceInput: string,
  compareInput: string,
  localInputs: LocalInputs = {}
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
  // A free product is free everywhere, so prices left there are dropped.
  const local = checkLocalPrices(price, price > 0 ? localInputs : {});
  if (!local.ok) {
    return local;
  }
  const { priceNgn, prices } = local;
  if (!compareInput.trim()) {
    return { ok: true, price, priceNgn, prices };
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
  return { ok: true, price, priceNgn, prices, compareAtPrice };
}
