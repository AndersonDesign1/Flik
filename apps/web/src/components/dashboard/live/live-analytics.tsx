"use client";

import { useState } from "react";
import { KpiStrip } from "@/components/dashboard/home/kpi-strip";
import type { KpiPeriod } from "@/components/dashboard/home/metrics";
import {
  analyticsKpis,
  KPI_PERIOD_OPTIONS,
  salesPeriods,
} from "@/components/dashboard/home/metrics";
import { SalesCard } from "@/components/dashboard/home/sales-card";
import { TopProducts } from "@/components/dashboard/home/top-products";
import { Card } from "@/components/ui/card";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { startOfLastDays, topProducts } from "@/lib/seller-stats";
import { DashboardSkeleton, NoStoreYet } from "./live-shared";
import { useSellerSales } from "./use-seller-sales";

/** How recent sales break down, by period. Visits aren't tracked yet. */
export function LiveAnalytics() {
  const { isLoading, hasStore, sales, now } = useSellerSales();
  const [days, setDays] = useState<KpiPeriod>(30);

  if (isLoading) {
    return <DashboardSkeleton />;
  }
  if (!hasStore && sales.length === 0) {
    return <NoStoreYet />;
  }

  const from = startOfLastDays(now, days);
  const recent = sales.filter((sale) => sale.paidAt >= from);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-end">
        <SegmentedControl
          label="Numbers for the last"
          onChange={(value) => setDays(Number(value) as KpiPeriod)}
          options={KPI_PERIOD_OPTIONS}
          value={String(days)}
        />
      </div>
      <KpiStrip kpis={analyticsKpis(sales, now, days)} now={now} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <SalesCard periods={salesPeriods(sales, now)} />
        </div>
        <TopProducts
          empty={`No sales in the last ${days} days.`}
          products={topProducts(recent)}
          title={`Best sellers, last ${days} days`}
        />
      </div>

      <Card className="flex flex-col gap-1">
        <h3 className="text-body-sm font-medium">Store visits</h3>
        <p className="text-body-sm text-muted-foreground text-pretty">
          Flik doesn’t count store visits yet, so traffic and conversion aren’t
          shown. The sales numbers above are exact.
        </p>
      </Card>
    </div>
  );
}
