"use client";

import { useQuery } from "convex/react";
import { useState } from "react";
import { HomeHeader } from "@/components/dashboard/home/home-header";
import { KpiStrip } from "@/components/dashboard/home/kpi-strip";
import type { KpiPeriod } from "@/components/dashboard/home/metrics";
import {
  homeKpis,
  KPI_PERIOD_OPTIONS,
  salesPeriods,
} from "@/components/dashboard/home/metrics";
import { PayoutNudge } from "@/components/dashboard/home/payout-nudge";
import { SalesCard } from "@/components/dashboard/home/sales-card";
import { SetupChecklist } from "@/components/dashboard/home/setup-checklist";
import { TopProducts } from "@/components/dashboard/home/top-products";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Skeleton } from "@/components/ui/skeleton";
import { useSession } from "@/hooks/use-auth";
import { setupSteps } from "@/lib/seller-home";
import { formatMoney, topProducts, totalsBetween } from "@/lib/seller-stats";
import { api } from "../../../../convex/_generated/api";
import { NoStoreYet, TruncatedNote } from "./live-shared";
import { SalesTable } from "./sales-table";
import { useSellerSales } from "./use-seller-sales";

function HomeSkeleton() {
  return (
    <div aria-busy className="flex flex-col gap-6">
      <span className="sr-only" role="status">
        Loading your store…
      </span>
      <Skeleton className="h-14 w-72" />
      <Skeleton className="h-32" />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Skeleton className="h-96 lg:col-span-2" />
        <Skeleton className="h-96" />
      </div>
      <Skeleton className="h-96" />
    </div>
  );
}

/** The seller's home page, from their real paid orders. */
export function LiveOverview() {
  const { isLoading, hasStore, sales, now, truncated } = useSellerSales();
  const { user } = useSession();
  const [days, setDays] = useState<KpiPeriod>(30);
  const payout = useQuery(api.payments.getMyPayoutStatus);
  const products = useQuery(api.products.listMyProducts, {
    paginationOpts: { numItems: 1, cursor: null },
  });

  if (isLoading) {
    return <HomeSkeleton />;
  }
  if (!hasStore && sales.length === 0) {
    return <NoStoreYet />;
  }

  const hasSale = sales.length > 0;
  const allTime = totalsBetween(sales, 0, now + 1);
  const bankAdded = payout?.bankAdded ?? false;
  const steps = setupSteps({
    hasStore,
    hasProduct: (products?.page.length ?? 0) > 0 || hasSale,
    bankAdded,
    hasSale,
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <HomeHeader name={user?.name} />
        <SegmentedControl
          label="Numbers for the last"
          onChange={(value) => setDays(Number(value) as KpiPeriod)}
          options={KPI_PERIOD_OPTIONS}
          value={String(days)}
        />
      </div>

      {hasSale || products === undefined ? null : (
        <SetupChecklist steps={steps} />
      )}
      <KpiStrip
        alert={
          hasSale && payout && !bankAdded ? (
            <PayoutNudge earned={formatMoney(allTime.netMinor)} />
          ) : undefined
        }
        kpis={homeKpis(sales, now, days)}
        now={now}
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <SalesCard periods={salesPeriods(sales, now)} />
        </div>
        <TopProducts products={topProducts(sales)} />
      </div>

      <SalesTable limit={10} sales={sales} />
      {truncated ? <TruncatedNote /> : null}
    </div>
  );
}
