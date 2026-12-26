import type { Currency } from "../../convex/lib/fees";

/**
 * The currency prices show in. The proxy sets it for visitors from Nigeria
 * until they close the browser, and picking one keeps it for a year.
 */
export const CURRENCY_COOKIE = "flik_currency";

/** Naira in Nigeria, dollars everywhere else. */
export const currencyForCountry = (country: string | null): Currency =>
  country?.toUpperCase() === "NG" ? "NGN" : "USD";

/** The country Cloudflare puts on every request. */
export const COUNTRY_HEADER = "cf-ipcountry";

export interface Priced {
  /** In dollars. 0 is free, in every currency. */
  price: number;
  /** In naira. Without one, a paid product sells in dollars only. */
  priceNgn?: number;
}

/** Whether a product can be bought in naira. */
export const sellsInNaira = ({ price, priceNgn }: Priced) =>
  price === 0 || priceNgn !== undefined;

/** A product's price in the wanted currency, or in dollars if it has none. */
export function priceIn(
  product: Priced,
  wanted: Currency
): { amount: number; currency: Currency } {
  const { price, priceNgn } = product;
  if (wanted === "NGN" && price > 0 && priceNgn !== undefined) {
    return { amount: priceNgn, currency: "NGN" };
  }
  return { amount: price, currency: "USD" };
}

/**
 * What a bag costs. An order is paid in one currency, so one product without a
 * naira price puts the whole bag in dollars. `inDollarsFor` names it.
 */
export function priceBag(
  items: (Priced & { name: string })[],
  wanted: Currency
): { currency: Currency; inDollarsFor?: string; total: number } {
  const blocker = items.find((item) => !sellsInNaira(item));
  const currency = blocker ? "USD" : wanted;
  // Added up in cents or kobo, the way the order does it.
  const minor = items.reduce(
    (sum, item) => sum + Math.round(priceIn(item, currency).amount * 100),
    0
  );
  return {
    currency,
    inDollarsFor: wanted === "NGN" ? blocker?.name : undefined,
    total: minor / 100,
  };
}
