"use client";

import { AnalyticsChart } from "@/components/dashboard/analytics/analytics-chart";
import { MetricCard } from "@/components/shared/metric-card";
import { ProgressBarList } from "@/components/shared/progress-bar-list";
import { Card } from "@/components/ui/card";
import {
  dailyRevenue,
  formatMoney,
  percentChange,
  startOfLastDays,
  topProducts,
  totalsBetween,
} from "@/lib/seller-stats";
import { PRODUCT_COLORS } from "./live-overview";
import { DashboardSkeleton, NoStoreYet } from "./live-shared";
import { useSellerSales } from "./use-seller-sales";

/** Sales over the last 30 days. Visitor tracking isn't built yet. */
export function LiveAnalytics() {
  const { isLoading, hasStore, sales, now } = useSellerSales();

  if (isLoading) {
    return <DashboardSkeleton />;
  }
  if (!hasStore && sales.length === 0) {
    return <NoStoreYet />;
  }

  // The same 30 calendar days as the daily chart, and the 30 before them.
  const from = startOfLastDays(now, 30);
  const last30 = totalsBetween(sales, from, now + 1);
  const prev30 = totalsBetween(sales, startOfLastDays(from - 1, 30), from);
  const recent = sales.filter((sale) => sale.paidAt >= from);
  const best = topProducts(recent);
  const bestUnits = best.reduce((sum, p) => sum + p.unitsSold, 0);
  const average = last30.orders
    ? Math.round(last30.revenueMinor / last30.orders)
    : 0;
  const previousAverage = prev30.orders
    ? Math.round(prev30.revenueMinor / prev30.orders)
    : 0;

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
          subtext="Last 30 days"
          title="Orders"
          value={last30.orders.toLocaleString()}
          {...metric(last30.orders, prev30.orders)}
        />
        <MetricCard
          subtext="Last 30 days"
          title="Average order"
          value={formatMoney(average)}
          {...metric(average, previousAverage)}
        />
        <MetricCard
          subtext="Last 30 days"
          title="Products sold"
          value={last30.unitsSold.toLocaleString()}
          {...metric(last30.unitsSold, prev30.unitsSold)}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="flex flex-col gap-4 lg:col-span-2">
          <div className="flex flex-col gap-1">
            <h3 className="text-muted-foreground text-sm font-medium">
              Daily sales
            </h3>
            <p className="text-foreground text-2xl font-bold tracking-tight tabular-nums">
              {formatMoney(last30.revenueMinor)}
            </p>
            <p className="text-muted-foreground text-xs">Last 30 days</p>
          </div>
          <AnalyticsChart data={dailyRevenue(sales, now)} partialLast />
        </Card>
        <ProgressBarList
          emptyMessage="No sales in the last 30 days."
          formatValue={(units) =>
            `${units.toLocaleString()} ${units === 1 ? "sale" : "sales"}`
          }
          items={best.map((product, index) => ({
            name: product.name,
            value: product.unitsSold,
            percent: bestUnits
              ? Math.round((product.unitsSold / bestUnits) * 100)
              : 0,
            color: PRODUCT_COLORS[index % PRODUCT_COLORS.length],
          }))}
          title="Best sellers, last 30 days"
        />
      </div>

      <Card className="flex flex-col gap-1">
        <h3 className="text-foreground text-sm font-semibold">
          Visitors and traffic
        </h3>
        <p className="text-muted-foreground text-sm">
          Flik doesn't track store visits yet, so visitor counts, traffic
          sources and conversion rates aren't shown. Sales above are exact.
        </p>
      </Card>
    </div>
  );
}
