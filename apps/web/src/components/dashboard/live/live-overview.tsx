"use client";

import { useQuery } from "convex/react";
import { HeroShelf } from "@/components/dashboard/home/hero-shelf";
import { KpiStrip } from "@/components/dashboard/home/kpi-strip";
import { LatestSales } from "@/components/dashboard/home/latest-sales";
import { homeKpis, salesPeriods } from "@/components/dashboard/home/metrics";
import { PayoutNudge } from "@/components/dashboard/home/payout-nudge";
import { SalesCard } from "@/components/dashboard/home/sales-card";
import { SetupChecklist } from "@/components/dashboard/home/setup-checklist";
import { LivePeek } from "@/components/live/live-peek";
import { DemoBanner } from "@/components/shared/demo-banner";
import { GROUNDS } from "@/components/shared/page-ground";
import { Skeleton } from "@/components/ui/skeleton";
import { useSession } from "@/hooks/use-auth";
import { useKpiPeriod } from "@/hooks/use-kpi-period";
import { useProductLooks } from "@/hooks/use-product-looks";
import { setupSteps } from "@/lib/seller-home";
import {
  formatMoney,
  startOfLastDays,
  topProducts,
  totalsBetween,
} from "@/lib/seller-stats";
import { cn } from "@/lib/utils";
import { api } from "../../../../convex/_generated/api";
import { CurrencySwitch } from "./currency-switch";
import { NoStoreYet, TruncatedNote } from "./live-shared";
import { useSellerSales } from "./use-seller-sales";

function HomeSkeleton() {
  return (
    <div aria-busy>
      <span className="sr-only" role="status">
        Loading your store…
      </span>
      <div className={cn("h-72", GROUNDS.pink)} />
      <div className="bg-shelf h-19" />
      <div className="flex max-w-400 flex-col gap-10 px-4 py-6 sm:p-8">
        <Skeleton className="h-60" />
        <Skeleton className="h-24" />
        <Skeleton className="h-80" />
      </div>
    </div>
  );
}

/** The seller's home page, from their real paid orders. */
export function LiveOverview() {
  const {
    allSales,
    currency,
    currencySwitch,
    isLoading,
    hasStore,
    sales,
    now,
    truncated,
  } = useSellerSales();
  const { user } = useSession();
  const [days, setDays] = useKpiPeriod();
  const looks = useProductLooks();
  const payout = useQuery(api.payments.getMyPayoutStatus);
  const products = useQuery(api.products.listMyProducts, {
    paginationOpts: { numItems: 1, cursor: null },
  });

  if (isLoading) {
    return <HomeSkeleton />;
  }
  if (!hasStore && sales.length === 0) {
    return (
      <div className="p-4 sm:p-8">
        <NoStoreYet />
      </div>
    );
  }

  const hasSale = sales.length > 0;
  const allTime = totalsBetween(sales, 0, now + 1);
  const recent = sales.filter(
    (sale) => sale.paidAt >= startOfLastDays(now, days)
  );
  const bankAdded = payout?.bankAdded ?? false;
  const steps = setupSteps({
    hasStore,
    hasProduct: (products?.page.length ?? 0) > 0 || hasSale,
    bankAdded,
    hasSale,
  });
  const [cameIn, ...others] = homeKpis(sales, now, days, currency);

  return (
    <>
      <HeroShelf
        best={topProducts(recent)}
        change={cameIn?.change}
        currency={currency}
        days={days}
        hrefFor={(id) => `/sell/products/${id}/edit`}
        looks={looks}
        name={user?.name}
        onDays={setDays}
        total={cameIn?.value ?? formatMoney(0, currency)}
      >
        <CurrencySwitch {...currencySwitch} />
      </HeroShelf>
      <div className="flex w-full max-w-400 flex-col gap-10 px-4 py-6 sm:p-8">
        <DemoBanner />
        {hasSale || products === undefined ? null : (
          <SetupChecklist steps={steps} />
        )}
        <LivePeek />
        <KpiStrip
          alert={
            hasSale && payout && !bankAdded ? (
              <PayoutNudge earned={formatMoney(allTime.netMinor, currency)} />
            ) : undefined
          }
          kpis={others}
          now={now}
          open
        />
        <div className="grid grid-cols-1 gap-x-12 gap-y-10 lg:grid-cols-3">
          <div className="min-w-0 lg:col-span-2">
            <SalesCard
              currency={currency}
              open
              periods={salesPeriods(sales, now)}
            />
          </div>
          <LatestSales sales={allSales} />
        </div>
        {truncated ? <TruncatedNote /> : null}
      </div>
    </>
  );
}
