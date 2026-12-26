/**
 * Money on the customer's side: product pages, the bag, checkout and orders.
 * Dollars always show cents ($29.00). Naira shows kobo only when there are any
 * (₦15,000).
 */
const formatters = new Map<string, Intl.NumberFormat>();

function formatterFor(currency: string, digits: number) {
  const key = `${currency}${digits}`;
  let formatter = formatters.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat("en-US", {
      currency,
      // "₦" rather than "NGN".
      currencyDisplay: "narrowSymbol",
      maximumFractionDigits: digits,
      minimumFractionDigits: digits,
      style: "currency",
    });
    formatters.set(key, formatter);
  }
  return formatter;
}

/** An amount in whole dollars or naira, like 29 or 15000. */
export function formatPrice(amount: number, currency = "USD") {
  const code = currency.toUpperCase();
  const isWhole = Number.isInteger(Math.round(amount * 100) / 100);
  return formatterFor(code, code === "NGN" && isWhole ? 0 : 2).format(amount);
}

/** The same for an amount in cents or kobo. */
export const formatPriceMinor = (minor: number, currency?: string) =>
  formatPrice(minor / 100, currency);
