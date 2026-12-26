import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Currency, LocalCurrency } from "./fees";
import { LOCAL_CURRENCIES, localPriceProblem, priceProblem } from "./fees";

const price = v.optional(v.number());

/**
 * A product's own prices in currencies other than dollars and naira. Naira came
 * first and has its own field, `priceNgn`.
 */
export const pricesValidator = v.object({
  AUD: price,
  CAD: price,
  EUR: price,
  GBP: price,
  GHS: price,
  KES: price,
  MWK: price,
  RWF: price,
  TZS: price,
  UGX: price,
  XAF: price,
  XOF: price,
  ZMW: price,
} satisfies Record<Exclude<LocalCurrency, "NGN">, typeof price>);

export type Prices = Infer<typeof pricesValidator>;

export interface Priced {
  /** In dollars. 0 is free, in every currency. */
  price: number;
  /** In naira. Without one, a paid product isn't sold in naira. */
  priceNgn?: number;
  /** The same for every other currency. */
  prices?: Prices;
}

/** What a product costs in a currency, or undefined if it isn't sold in it. */
export function ownPrice(product: Priced, currency: Currency) {
  if (product.price === 0 || currency === "USD") {
    return product.price;
  }
  return currency === "NGN" ? product.priceNgn : product.prices?.[currency];
}

/** The first thing wrong with a product's prices, or null if there's nothing. */
export function pricesProblem(product: Priced) {
  const problem = priceProblem(product.price);
  if (problem) {
    return problem;
  }
  for (const currency of LOCAL_CURRENCIES) {
    const local =
      currency === "NGN" ? product.priceNgn : product.prices?.[currency];
    const wrong =
      local === undefined
        ? null
        : localPriceProblem(product.price, local, currency);
    if (wrong) {
      return wrong;
    }
  }
  return null;
}
