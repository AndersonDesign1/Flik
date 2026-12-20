/**
 * Numbers and states for the seller's home page. Pure, so it is unit-tested;
 * dates use the browser's time zone, like the rest of the dashboard.
 */
import type { Sale } from "./seller-stats";
import { startOfLastDays } from "./seller-stats";

export type DailyMetric =
  "revenue" | "net" | "orders" | "customers" | "units" | "average";

/**
 * One value per calendar day for the last `days` days, today last. Money is
 * in major units; customers counts distinct buyers on that day, units counts
 * products sold and average is that day's sales over its orders.
 */
export function dailyMetric(
  sales: Sale[],
  now: number,
  metric: DailyMetric,
  days = 30
) {
  const first = startOfLastDays(now, days);
  const values = new Array<number>(days).fill(0);
  const orders = new Array<number>(days).fill(0);
  const buyers = Array.from({ length: days }, () => new Set<string>());
  const start = new Date(first);
  for (const sale of sales) {
    const paid = new Date(sale.paidAt);
    const index = Math.round(
      (new Date(paid.getFullYear(), paid.getMonth(), paid.getDate()).getTime() -
        start.getTime()) /
        86_400_000
    );
    if (index < 0 || index >= days || sale.paidAt > now) {
      continue;
    }
    orders[index] += 1;
    if (metric === "revenue" || metric === "average") {
      values[index] += sale.amountMinor / 100;
    } else if (metric === "net") {
      values[index] += (sale.amountMinor - sale.platformFeeMinor) / 100;
    } else if (metric === "orders") {
      values[index] += 1;
    } else if (metric === "units") {
      values[index] += sale.items.length;
    } else {
      buyers[index].add(sale.buyerId);
    }
  }
  if (metric === "customers") {
    return buyers.map((set) => set.size);
  }
  if (metric === "average") {
    return values.map((value, day) =>
      orders[day] ? Math.round((value / orders[day]) * 100) / 100 : 0
    );
  }
  return values.map((value) => Math.round(value * 100) / 100);
}

/** "Good morning" before noon, "Good afternoon" until 6 PM, then evening. */
export function greeting(hour: number) {
  if (hour < 12) {
    return "Good morning";
  }
  if (hour < 18) {
    return "Good afternoon";
  }
  return "Good evening";
}

const SPACES = /\s+/u;

/** The first word of a name, or nothing for an empty or email-like one. */
export function firstName(name: string | null | undefined) {
  const first = name?.trim().split(SPACES)[0] ?? "";
  return first.includes("@") ? "" : first;
}

export interface SetupInput {
  bankAdded: boolean;
  hasProduct: boolean;
  hasSale: boolean;
  hasStore: boolean;
}

export interface SetupStep {
  done: boolean;
  href: string;
  id: "store" | "product" | "bank" | "sale";
  label: string;
}

/** The four steps to a first sale, in the order a new seller does them. */
export function setupSteps(input: SetupInput): SetupStep[] {
  return [
    {
      id: "store",
      label: "Create your store",
      href: "/account/start-selling",
      done: input.hasStore,
    },
    {
      id: "product",
      label: "Add your first product",
      href: "/dashboard/products/new",
      done: input.hasProduct,
    },
    {
      id: "bank",
      label: "Add the bank you want paid to",
      href: "/dashboard/payouts",
      done: input.bankAdded,
    },
    {
      id: "sale",
      label: "Share your store and make a sale",
      href: "/dashboard/products",
      done: input.hasSale,
    },
  ];
}
