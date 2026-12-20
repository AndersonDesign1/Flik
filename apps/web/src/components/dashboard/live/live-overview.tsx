"use client";

import { OverviewChart } from "@/components/dashboard/overview-chart";
import { MetricCard } from "@/components/shared/metric-card";
import { ProgressBarList } from "@/components/shared/progress-bar-list";
import { Card } from "@/components/ui/card";
import {
  formatMoney,
  monthlyRevenue,
  percentChange,
  startOfLastDays,
  topProducts,
  totalsBetween,
} from "@/lib/seller-stats";
import { DashboardSkeleton, NoStoreYet, TruncatedNote } from "./live-shared";
import { SalesTable } from "./sales-table";
import { useSellerSales } from "./use-seller-sales";

export const PRODUCT_COLORS = [
  "bg-primary",
  "bg-accent-teal",
  "bg-amber-500",
  "bg-gray-400",
  "bg-gray-300",
];

/** The seller's overview, from their real paid orders. */
export function LiveOverview() {
  const { isLoading, hasStore, sales, now, truncated } = useSellerSales();

  if (isLoading) {
    return <DashboardSkeleton />;
  }
  if (!hasStore && sales.length === 0) {
    return <NoStoreYet />;
  }

  // "Last 30 days" means the same calendar days on every dashboard page.
  const from = startOfLastDays(now, 30);
  const last30 = totalsBetween(sales, from, now + 1);
  const prev30 = totalsBetween(sales, startOfLastDays(from - 1, 30), from);
  const allTime = totalsBetween(sales, 0, now + 1);
  const best = topProducts(sales);
  const bestTotal = best.reduce((sum, p) => sum + p.revenueMinor, 0);
  const monthly = monthlyRevenue(sales, now);
  // The 12 months before, matched month by month, as the dashed ghost.
  // Day 1 first, so Feb 29 doesn't roll into March of the year before.
  const yearBefore = new Date(now);
  yearBefore.setDate(1);
  yearBefore.setFullYear(yearBefore.getFullYear() - 1);
  const monthlyBefore = monthlyRevenue(sales, yearBefore.getTime());
  const hasYearBefore = monthlyBefore.some((month) => month.total > 0);

  const metric = (current: number, previous: number) => {
    const change = percentChange(current, previous);
    return change ? { trend: change.label, trendUp: change.up } : {};
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          subtext="Last 30 days"
          title="Sales"
          value={formatMoney(last30.revenueMinor)}
          {...metric(last30.revenueMinor, prev30.revenueMinor)}
        />
        <MetricCard
          subtext="Last 30 days, after Flik's fee"
          title="Your earnings"
          value={formatMoney(last30.netMinor)}
          {...metric(last30.netMinor, prev30.netMinor)}
        />
        <MetricCard
          subtext="Last 30 days"
          title="Orders"
          value={last30.orders.toLocaleString()}
          {...metric(last30.orders, prev30.orders)}
        />
        <MetricCard
          subtext="Last 30 days"
          title="Customers"
          value={last30.customers.toLocaleString()}
          {...metric(last30.customers, prev30.customers)}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="flex flex-col gap-4 lg:col-span-2">
          <div className="flex flex-col gap-1">
            <h3 className="text-muted-foreground text-sm font-medium">
              Sales, all time
            </h3>
            <p className="text-foreground text-2xl font-bold tracking-tight tabular-nums">
              {formatMoney(allTime.revenueMinor)}
            </p>
            <p className="text-muted-foreground text-xs">
              {allTime.orders.toLocaleString()}{" "}
              {allTime.orders === 1 ? "order" : "orders"} · last 12 months shown
            </p>
          </div>
          <OverviewChart
            data={monthly}
            partialLast
            partialNote="So far this month"
            previous={hasYearBefore ? monthlyBefore : undefined}
          />
        </Card>
        <ProgressBarList
          emptyMessage="Your best sellers show up here after your first sale."
          formatValue={(minor) => formatMoney(minor)}
          items={best.map((product, index) => ({
            name: product.name,
            value: product.revenueMinor,
            percent: bestTotal
              ? Math.round((product.revenueMinor / bestTotal) * 100)
              : 0,
            color: PRODUCT_COLORS[index % PRODUCT_COLORS.length],
          }))}
          title="Top products"
        />
      </div>

      <SalesTable limit={10} sales={sales} />
      {truncated ? <TruncatedNote /> : null}
    </div>
  );
}
