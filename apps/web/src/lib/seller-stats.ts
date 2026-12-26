/**
 * Turns a seller's paid orders into dashboard numbers. Pure, so it is
 * unit-tested and runs in the browser, where dates use the seller's own
 * time zone.
 */

import { displayOf, dropsCents } from "./money";

export interface Sale {
  amountMinor: number;
  buyerEmail: string;
  buyerId: string;
  buyerName: string;
  currency: string;
  items: Array<{ name: string; price: number; productId: string }>;
  orderId: string;
  paidAt: number;
  platformFeeMinor: number;
}

/**
 * The currencies in these sales, the most recent sale's first. Free orders are
 * kept as dollars, so they come last: a giveaway doesn't turn a naira store's
 * screens to dollars.
 */
export function currenciesOf(sales: Sale[]) {
  const newestFirst = [...sales].sort(
    (a, b) =>
      Number(b.amountMinor > 0) - Number(a.amountMinor > 0) ||
      b.paidAt - a.paidAt
  );
  return [...new Set(newestFirst.map((sale) => sale.currency))];
}

/**
 * Sales in one currency. There's no exchange rate, so the totals below only
 * mean something for sales that share a currency: filter with this first.
 */
export function salesIn(sales: Sale[], currency: string) {
  return sales.filter((sale) => sale.currency === currency);
}

/** The chosen currency, else `start`, while the store has sales in it. */
export function pickCurrency(
  currencies: string[],
  chosen: string | null,
  start?: string
) {
  return (
    [chosen, start].find((wanted) => currencies.includes(wanted ?? "")) ??
    currencies[0] ??
    "USD"
  );
}

export interface Money {
  amountMinor: number;
  currency: string;
}

/** What each currency adds up to, in the order the currencies first show up. */
export function sumByCurrency(rows: Money[]): Money[] {
  const totals = new Map<string, number>();
  for (const { amountMinor, currency } of rows) {
    totals.set(currency, (totals.get(currency) ?? 0) + amountMinor);
  }
  return [...totals].map(([currency, amountMinor]) => ({
    amountMinor,
    currency,
  }));
}

export const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Local midnight that starts the last `days` calendar days, today included.
 * The daily chart starts here too, so headline totals and bars agree.
 */
export function startOfLastDays(now: number, days: number) {
  const today = new Date(now);
  return new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() - (days - 1)
  ).getTime();
}

export interface Totals {
  customers: number;
  feeMinor: number;
  netMinor: number;
  orders: number;
  revenueMinor: number;
  unitsSold: number;
}

/** Totals for sales paid in [from, to). */
export function totalsBetween(sales: Sale[], from: number, to: number): Totals {
  const buyers = new Set<string>();
  const totals: Totals = {
    customers: 0,
    feeMinor: 0,
    netMinor: 0,
    orders: 0,
    revenueMinor: 0,
    unitsSold: 0,
  };
  for (const sale of sales) {
    if (sale.paidAt < from || sale.paidAt >= to) {
      continue;
    }
    totals.orders += 1;
    totals.revenueMinor += sale.amountMinor;
    totals.feeMinor += sale.platformFeeMinor;
    totals.unitsSold += sale.items.length;
    buyers.add(sale.buyerId);
  }
  totals.netMinor = totals.revenueMinor - totals.feeMinor;
  totals.customers = buyers.size;
  return totals;
}

/** "+12%" or "-5%" against the period before, or nothing without a base. */
export function percentChange(current: number, previous: number) {
  if (previous === 0) {
    return;
  }
  // One decimal, so a 0.4% move never reads as 1%. The chip's arrow shows
  // the direction, so the label carries no sign.
  const change = ((current - previous) / previous) * 100;
  const rounded = Math.round(Math.abs(change) * 10) / 10;
  return {
    label: `${rounded.toFixed(1)}%`,
    up: change >= 0,
  };
}

/** Revenue per calendar month, oldest first, ending with this month. */
export function monthlyRevenue(sales: Sale[], now: number, months = 12) {
  const end = new Date(now);
  const buckets: Array<{ key: string; name: string; total: number }> = [];
  for (let offset = months - 1; offset >= 0; offset -= 1) {
    const month = new Date(end.getFullYear(), end.getMonth() - offset, 1);
    buckets.push({
      key: `${month.getFullYear()}-${month.getMonth()}`,
      name: month.toLocaleString("en-US", { month: "short" }),
      total: 0,
    });
  }
  const byKey = new Map(buckets.map((bucket) => [bucket.key, bucket]));
  for (const sale of sales) {
    const paid = new Date(sale.paidAt);
    const bucket = byKey.get(`${paid.getFullYear()}-${paid.getMonth()}`);
    if (bucket) {
      bucket.total += sale.amountMinor;
    }
  }
  return buckets.map(({ name, total }) => ({ name, total: total / 100 }));
}

/** Revenue per day for the last `days` days, ending today. */
export function dailyRevenue(sales: Sale[], now: number, days = 30) {
  const first = new Date(startOfLastDays(now, days));
  const buckets: Array<{ key: string; name: string; total: number }> = [];
  for (let offset = 0; offset < days; offset += 1) {
    const day = new Date(
      first.getFullYear(),
      first.getMonth(),
      first.getDate() + offset
    );
    buckets.push({
      key: day.toDateString(),
      name: day.toLocaleString("en-US", { month: "short", day: "numeric" }),
      total: 0,
    });
  }
  const byKey = new Map(buckets.map((bucket) => [bucket.key, bucket]));
  for (const sale of sales) {
    const bucket = byKey.get(new Date(sale.paidAt).toDateString());
    if (bucket) {
      bucket.total += sale.amountMinor;
    }
  }
  return buckets.map(({ name, total }) => ({ name, total: total / 100 }));
}

export interface ProductSales {
  name: string;
  productId: string;
  revenueMinor: number;
  unitsSold: number;
}

/** Best sellers by revenue. */
export function topProducts(sales: Sale[], limit = 5): ProductSales[] {
  const byProduct = new Map<string, ProductSales>();
  for (const sale of sales) {
    for (const item of sale.items) {
      const entry = byProduct.get(item.productId) ?? {
        name: item.name,
        productId: item.productId,
        revenueMinor: 0,
        unitsSold: 0,
      };
      entry.revenueMinor += Math.round(item.price * 100);
      entry.unitsSold += 1;
      byProduct.set(item.productId, entry);
    }
  }
  return [...byProduct.values()]
    .sort((a, b) => b.revenueMinor - a.revenueMinor)
    .slice(0, limit);
}

export interface CustomerSummary {
  email: string;
  firstOrderAt: number;
  id: string;
  lastOrderAt: number;
  name: string;
  orders: number;
  products: string[];
  spentMinor: number;
}

/** One row per buyer, biggest spenders first. */
export function customersFrom(sales: Sale[]): CustomerSummary[] {
  const byBuyer = new Map<string, CustomerSummary>();
  for (const sale of sales) {
    const entry = byBuyer.get(sale.buyerId) ?? {
      email: sale.buyerEmail,
      firstOrderAt: sale.paidAt,
      id: sale.buyerId,
      lastOrderAt: sale.paidAt,
      name: sale.buyerName,
      orders: 0,
      products: [],
      spentMinor: 0,
    };
    entry.orders += 1;
    entry.spentMinor += sale.amountMinor;
    entry.firstOrderAt = Math.min(entry.firstOrderAt, sale.paidAt);
    entry.lastOrderAt = Math.max(entry.lastOrderAt, sale.paidAt);
    for (const item of sale.items) {
      if (!entry.products.includes(item.name)) {
        entry.products.push(item.name);
      }
    }
    byBuyer.set(sale.buyerId, entry);
  }
  return [...byBuyer.values()].sort(
    (a, b) => b.spentMinor - a.spentMinor || b.lastOrderAt - a.lastOrderAt
  );
}

const moneyFormatters = new Map<string, Intl.NumberFormat>();

type MoneyStyle = "compact" | "full" | "whole";

const MONEY_STYLES: Record<MoneyStyle, Intl.NumberFormatOptions> = {
  // Node's ICU pads "$40" to "$40.0" without a minimum, which broke hydration.
  compact: {
    maximumFractionDigits: 1,
    minimumFractionDigits: 0,
    notation: "compact",
  },
  // Said outright: francs and Ugandan shillings would round an average.
  full: { maximumFractionDigits: 2, minimumFractionDigits: 2 },
  whole: { maximumFractionDigits: 0 },
};

function moneyFormatter(currency: string, style: MoneyStyle) {
  const key = `${currency} ${style}`;
  let formatter = moneyFormatters.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat("en-US", {
      currency,
      currencyDisplay: displayOf(currency),
      style: "currency",
      ...MONEY_STYLES[style],
    });
    moneyFormatters.set(key, formatter);
  }
  return formatter;
}

/**
 * Formats minor units as money: 1250 → "$12.50". Naira and
 * mobile money currencies leave out empty cents: 1500000 → "₦15,000".
 */
export function formatMoney(minor: number, currency = "USD") {
  const isWhole = dropsCents(currency) && minor % 100 === 0;
  return moneyFormatter(currency, isWhole ? "whole" : "full").format(
    minor / 100
  );
}

/** Short money for chart axes: 1250 → "$1.3K". */
export function formatCompactMoney(major: number, currency = "USD") {
  return moneyFormatter(currency, "compact").format(major);
}

const moneyList = new Intl.ListFormat("en-US");

/** Totals side by side, never added up: "₦15,000 and $29.00". */
export function formatTotals(totals: Money[]) {
  return moneyList.format(
    totals.map(({ amountMinor, currency }) =>
      formatMoney(amountMinor, currency)
    )
  );
}

/** A short, readable order number from a Convex id. */
export function orderNumber(orderId: string) {
  return `#${orderId.slice(-6).toUpperCase()}`;
}
