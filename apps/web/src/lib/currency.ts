import type { Currency } from "../../convex/lib/fees";
import type { Priced } from "../../convex/lib/prices";
import { ownPrice } from "../../convex/lib/prices";

/**
 * The currency prices show in. The proxy sets it from the visitor's country
 * until they close the browser, and picking one keeps it for a year.
 */
export const CURRENCY_COOKIE = "flik_currency";

/** The countries that start in each currency. Everywhere else is dollars. */
const COUNTRIES: Partial<Record<Currency, string>> = {
  AUD: "AU",
  CAD: "CA",
  EUR: "AD AT BE BG CY DE EE ES FI FR GR HR IE IT LT LU LV MC ME MT NL PT SI SK SM VA XK",
  GBP: "GB GG IM JE",
  GHS: "GH",
  KES: "KE",
  MWK: "MW",
  NGN: "NG",
  RWF: "RW",
  TZS: "TZ",
  UGX: "UG",
  XAF: "CG CM GA",
  XOF: "BF BJ CI SN",
  ZMW: "ZM",
};

const CURRENCY_OF = new Map(
  Object.entries(COUNTRIES).flatMap(([currency, countries]) =>
    countries.split(" ").map((country) => [country, currency as Currency])
  )
);

/** The currency someone in this country starts in. */
export const currencyForCountry = (country: string | null): Currency =>
  CURRENCY_OF.get(country?.toUpperCase() ?? "") ?? "USD";

/** The country Cloudflare puts on every request. */
export const COUNTRY_HEADER = "cf-ipcountry";

/** Whether a product can be bought in a currency. */
export const sellsIn = (product: Priced, currency: Currency) =>
  ownPrice(product, currency) !== undefined;

/** A product's price in the wanted currency, or in dollars if it has none. */
export function priceIn(
  product: Priced,
  wanted: Currency
): { amount: number; currency: Currency } {
  const amount = product.price > 0 ? ownPrice(product, wanted) : undefined;
  return amount === undefined
    ? { amount: product.price, currency: "USD" }
    : { amount, currency: wanted };
}

/**
 * What a bag costs. An order is paid in one currency, so one product without a
 * price in the wanted one puts the whole bag in dollars. `inDollarsFor` names
 * it.
 */
export function priceBag(
  items: (Priced & { name: string })[],
  wanted: Currency
): { currency: Currency; inDollarsFor?: string; total: number } {
  const blocker = items.find((item) => !sellsIn(item, wanted));
  const currency = blocker ? "USD" : wanted;
  // Added up in minor units, the way the order does it.
  const minor = items.reduce(
    (sum, item) => sum + Math.round(priceIn(item, currency).amount * 100),
    0
  );
  return { currency, inDollarsFor: blocker?.name, total: minor / 100 };
}
