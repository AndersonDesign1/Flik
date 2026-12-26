import type { Money } from "./seller-stats";
import { sumByCurrency } from "./seller-stats";

export interface RungSale {
  amountMinor: number;
  at: number;
  currency: string;
  feeMinor?: number;
  id: string;
  kind: "purchase" | "sale";
  party: string;
  product: string;
  unread: boolean;
}

export interface Moment<T> {
  count: number;
  /** The very first sale gets the whole screen. */
  first: boolean;
  latest: T;
  /** What came in, one total per currency. */
  totals: Money[];
}

/**
 * What to ring the bell for: sales newer than the last one this browser rang
 * for. `rang` is null the first time, when old sales mustn't all ring at once.
 */
export function momentFor<T extends RungSale>(
  items: T[],
  rang: number | null
): Moment<T> | null {
  const sales = items.filter((item) => item.kind === "sale");
  const [latest] = sales;
  if (!latest) {
    return null;
  }
  const first = sales.length === 1;
  if (rang === null) {
    return first && latest.unread
      ? { count: 1, first, latest, totals: sumByCurrency([latest]) }
      : null;
  }
  const fresh = sales.filter((sale) => sale.at > rang);
  return fresh.length > 0
    ? {
        count: fresh.length,
        first,
        latest,
        totals: sumByCurrency(fresh),
      }
    : null;
}
