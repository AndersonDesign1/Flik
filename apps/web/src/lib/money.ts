import { isCurrency, rulesFor } from "../../convex/lib/fees";

/**
 * Money on the customer's side: product pages, the bag, checkout and orders.
 * Card currencies always show cents ($29.00). Naira and mobile money currencies
 * show them only when there are any (₦15,000).
 */

/**
 * "₦" and "GH₵", not "NGN" and "GHS". The rest keep their usual sign, so
 * "CA$" and "A$" can't be taken for US dollars.
 */
export const displayOf = (currency: string) =>
  currency === "NGN" || currency === "GHS" ? "narrowSymbol" : "symbol";

/** Whether whole amounts are written without cents. */
export const dropsCents = (currency: string) =>
  isCurrency(currency) && rulesFor(currency).kind !== "card";

const formatters = new Map<string, Intl.NumberFormat>();

function formatterFor(currency: string, digits: number) {
  const key = `${currency}${digits}`;
  let formatter = formatters.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat("en-US", {
      currency,
      currencyDisplay: displayOf(currency),
      maximumFractionDigits: digits,
      minimumFractionDigits: digits,
      style: "currency",
    });
    formatters.set(key, formatter);
  }
  return formatter;
}

/** An amount in whole units, like 29 or 15000. */
export function formatPrice(amount: number, currency = "USD") {
  const code = currency.toUpperCase();
  const isWhole = Number.isInteger(Math.round(amount * 100) / 100);
  return formatterFor(code, dropsCents(code) && isWhole ? 0 : 2).format(amount);
}

/** The same for an amount in minor units. */
export const formatPriceMinor = (minor: number, currency?: string) =>
  formatPrice(minor / 100, currency);
