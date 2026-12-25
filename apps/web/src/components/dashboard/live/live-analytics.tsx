"use client";

import Link from "next/link";
import { KpiStrip } from "@/components/dashboard/home/kpi-strip";
import {
  analyticsKpis,
  KPI_PERIOD_OPTIONS,
  salesPeriods,
} from "@/components/dashboard/home/metrics";
import { SalesCard } from "@/components/dashboard/home/sales-card";
import { TopProducts } from "@/components/dashboard/home/top-products";
import { TodaySteps } from "@/components/live/today-steps";
import { useLiveStore } from "@/components/live/use-live-store";
import { BandAside } from "@/components/shared/band-aside";
import { Card } from "@/components/ui/card";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { useKpiPeriod } from "@/hooks/use-kpi-period";
import { startOfLastDays, topProducts } from "@/lib/seller-stats";
import { DashboardSkeleton, NoStoreYet, TruncatedNote } from "./live-shared";
import { SalesTable } from "./sales-table";
import { useSellerSales } from "./use-seller-sales";

/** The day so far, from visits to sales. */
function VisitsToday() {
  const { today } = useLiveStore();
  return today ? (
    <Card className="flex flex-col gap-4">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-title-3 text-balance">
          Today, from the door to the sale
        </h2>
        <Link
          className="text-body-sm text-link underline-offset-4 hover:underline"
          href="/sell/live"
        >
          See who’s here now
        </Link>
      </div>
      <TodaySteps today={today} />
    </Card>
  ) : null;
}

/** How recent sales break down, by period, then every sale. */
export function LiveAnalytics() {
  const { isLoading, hasStore, sales, now, truncated } = useSellerSales();
  const [days, setDays] = useKpiPeriod();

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
      <BandAside>
        <SegmentedControl
          label="Numbers for the last"
          onChange={setDays}
          options={KPI_PERIOD_OPTIONS}
          value={String(days)}
        />
      </BandAside>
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

      <VisitsToday />

      <div className="scroll-mt-4" id="sales">
        <SalesTable sales={sales} title="All sales" />
      </div>
      {truncated ? <TruncatedNote /> : null}
    </div>
  );
}
