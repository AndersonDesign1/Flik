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
const money = (major: number) => formatMoney(Math.round(major * 100));
const whole = (value: number) => count.format(value);

interface KpiSpec {
  format: (value: number) => string;
  label: string;
  metric: DailyMetric;
  /** The 30 day figure, from the totals of that window. */
  total: (totals: Totals) => number;
  /** How the total reads, when it differs from `format` (money in cents). */
  value: (total: number) => string;
}

const average = (totals: Totals) =>
  totals.orders ? Math.round(totals.revenueMinor / totals.orders) : 0;

const SPECS: Record<string, KpiSpec> = {
  sales: {
    label: "Sales",
    metric: "revenue",
    total: (t) => t.revenueMinor,
    value: formatMoney,
    format: money,
  },
  earnings: {
    label: "Your earnings",
    metric: "net",
    total: (t) => t.netMinor,
    value: formatMoney,
    format: money,
  },
  orders: {
    label: "Orders",
    metric: "orders",
    total: (t) => t.orders,
    value: whole,
    format: whole,
  },
  customers: {
    label: "Customers",
    metric: "customers",
    total: (t) => t.customers,
    value: whole,
    format: whole,
  },
  average: {
    label: "Average order",
    metric: "average",
    total: average,
    value: formatMoney,
    format: money,
  },
  units: {
    label: "Products sold",
    metric: "units",
    total: (t) => t.unitsSold,
    value: whole,
    format: whole,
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
  days: KpiPeriod
): Kpi[] {
  const from = startOfLastDays(now, days);
  const current = totalsBetween(sales, from, now + 1);
  const before = totalsBetween(sales, startOfLastDays(from - 1, days), from);
  return keys.map((key) => {
    const spec = SPECS[key];
    const total = spec.total(current);
    return {
      label: spec.label,
      value: spec.value(total),
      change: percentChange(total, spec.total(before)),
      series: dailyMetric(sales, now, spec.metric, days),
      format: spec.format,
      days,
    };
  });
}

/** Home: what came in and who bought. */
export const homeKpis = (sales: Sale[], now: number, days: KpiPeriod = 30) =>
  kpis(["sales", "earnings", "orders", "customers"], sales, now, days);

/** Analytics: how the orders are shaped. */
export const analyticsKpis = (
  sales: Sale[],
  now: number,
  days: KpiPeriod = 30
) => kpis(["sales", "orders", "average", "units"], sales, now, days);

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
