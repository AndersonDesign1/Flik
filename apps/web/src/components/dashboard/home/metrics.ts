import type { Kpi } from "@/components/dashboard/home/kpi-strip";
import type { SalesPeriod } from "@/components/dashboard/home/sales-card";
import type { DailyMetric } from "@/lib/seller-home";
import { dailyMetric } from "@/lib/seller-home";
import type { Sale, Totals } from "@/lib/seller-stats";
import {
  dailyRevenue,
  formatMoney,
  monthlyRevenue,
  percentChange,
  startOfLastDays,
  totalsBetween,
} from "@/lib/seller-stats";

const count = new Intl.NumberFormat("en-US");

interface KpiSpec {
  isMoney: boolean;
  label: string;
  metric: DailyMetric;
  /** The figure for the period, from its totals. Money is in cents. */
  total: (totals: Totals) => number;
}

const average = (totals: Totals) =>
  totals.orders ? Math.round(totals.revenueMinor / totals.orders) : 0;

const SPECS: Record<string, KpiSpec> = {
  sales: {
    label: "Sales",
    metric: "revenue",
    total: (t) => t.revenueMinor,
    isMoney: true,
  },
  earnings: {
    label: "Your earnings",
    metric: "net",
    total: (t) => t.netMinor,
    isMoney: true,
  },
  orders: {
    label: "Orders",
    metric: "orders",
    total: (t) => t.orders,
    isMoney: false,
  },
  customers: {
    label: "Customers",
    metric: "customers",
    total: (t) => t.customers,
    isMoney: false,
  },
  average: {
    label: "Average order",
    metric: "average",
    total: average,
    isMoney: true,
  },
  units: {
    label: "Products sold",
    metric: "units",
    total: (t) => t.unitsSold,
    isMoney: false,
  },
};

/** The KPI windows a seller can pick, in days. */
export const KPI_PERIODS = [7, 14, 30] as const;
export type KpiPeriod = (typeof KPI_PERIODS)[number];
export const KPI_PERIOD_OPTIONS = KPI_PERIODS.map((days) => ({
  label: `${days}d`,
  value: String(days),
}));

function kpis(
  keys: string[],
  sales: Sale[],
  now: number,
  days: KpiPeriod,
  currency = "USD"
): Kpi[] {
  const from = startOfLastDays(now, days);
  const current = totalsBetween(sales, from, now + 1);
  const before = totalsBetween(sales, startOfLastDays(from - 1, days), from);
  return keys.map((key) => {
    const spec = SPECS[key];
    const total = spec.total(current);
    const money = (minor: number) => formatMoney(minor, currency);
    return {
      label: spec.label,
      value: spec.isMoney ? money(total) : count.format(total),
      change: percentChange(total, spec.total(before)),
      series: dailyMetric(sales, now, spec.metric, days),
      format: (value) =>
        spec.isMoney ? money(Math.round(value * 100)) : count.format(value),
      days,
    };
  });
}

/** Home: what came in and who bought. Every sale is in `currency`. */
export const homeKpis = (
  sales: Sale[],
  now: number,
  days: KpiPeriod = 30,
  currency?: string
) =>
  kpis(
    ["sales", "earnings", "orders", "customers"],
    sales,
    now,
    days,
    currency
  );

/** Analytics: how the orders are shaped. Every sale is in `currency`. */
export const analyticsKpis = (
  sales: Sale[],
  now: number,
  days: KpiPeriod = 30,
  currency?: string
) => kpis(["sales", "orders", "average", "units"], sales, now, days, currency);

/** The 30 day and 12 month views of the sales line. */
export function salesPeriods(sales: Sale[], now: number): SalesPeriod[] {
  const from = startOfLastDays(now, 30);
  const before = startOfLastDays(from - 1, 30);
  const yearStart = new Date(now);
  yearStart.setDate(1);
  yearStart.setMonth(yearStart.getMonth() - 11);
  yearStart.setHours(0, 0, 0, 0);
  // Day 1 first, so Feb 29 doesn't roll into March of the year before.
  const yearBefore = new Date(now);
  yearBefore.setDate(1);
  yearBefore.setFullYear(yearBefore.getFullYear() - 1);
  const monthlyBefore = monthlyRevenue(sales, yearBefore.getTime());
  return [
    {
      id: "30d",
      label: "30 days",
      data: dailyRevenue(sales, now),
      previous: totalsBetween(sales, before, from).orders
        ? dailyRevenue(sales, from - 1)
        : undefined,
      partialNote: "So far today",
      totalMinor: totalsBetween(sales, from, now + 1).revenueMinor,
    },
    {
      id: "12m",
      label: "12 months",
      data: monthlyRevenue(sales, now),
      previous: monthlyBefore.some((month) => month.total > 0)
        ? monthlyBefore
        : undefined,
      partialNote: "So far this month",
      totalMinor: totalsBetween(sales, yearStart.getTime(), now + 1)
        .revenueMinor,
    },
  ];
}
