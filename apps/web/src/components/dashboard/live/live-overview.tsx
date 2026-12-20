"use client";

import { useQuery } from "convex/react";
import { HomeHeader } from "@/components/dashboard/home/home-header";
import type { Kpi } from "@/components/dashboard/home/kpi-strip";
import { KpiStrip } from "@/components/dashboard/home/kpi-strip";
import { PayoutNudge } from "@/components/dashboard/home/payout-nudge";
import type { SalesPeriod } from "@/components/dashboard/home/sales-card";
import { SalesCard } from "@/components/dashboard/home/sales-card";
import { SetupChecklist } from "@/components/dashboard/home/setup-checklist";
import { TopProducts } from "@/components/dashboard/home/top-products";
import { Skeleton } from "@/components/ui/skeleton";
import { useSession } from "@/hooks/use-auth";
import { dailyMetric, setupSteps } from "@/lib/seller-home";
import type { Sale } from "@/lib/seller-stats";
import {
  dailyRevenue,
  formatMoney,
  monthlyRevenue,
  percentChange,
  startOfLastDays,
  topProducts,
  totalsBetween,
} from "@/lib/seller-stats";
import { api } from "../../../../convex/_generated/api";
import { NoStoreYet, TruncatedNote } from "./live-shared";
import { SalesTable } from "./sales-table";
import { useSellerSales } from "./use-seller-sales";

export const PRODUCT_COLORS = [
  "bg-primary",
  "bg-accent-teal",
  "bg-amber-500",
  "bg-gray-400",
  "bg-gray-300",
];

const count = new Intl.NumberFormat("en-US");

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

function kpisFor(sales: Sale[], now: number): Kpi[] {
  const from = startOfLastDays(now, 30);
  const last30 = totalsBetween(sales, from, now + 1);
  const prev30 = totalsBetween(sales, startOfLastDays(from - 1, 30), from);
  const money = (major: number) => formatMoney(Math.round(major * 100));
  const whole = (value: number) => count.format(value);
  return [
    {
      label: "Sales",
      value: formatMoney(last30.revenueMinor),
      change: percentChange(last30.revenueMinor, prev30.revenueMinor),
      series: dailyMetric(sales, now, "revenue"),
      format: money,
    },
    {
      label: "Your earnings",
      value: formatMoney(last30.netMinor),
      change: percentChange(last30.netMinor, prev30.netMinor),
      series: dailyMetric(sales, now, "net"),
      format: money,
    },
    {
      label: "Orders",
      value: whole(last30.orders),
      change: percentChange(last30.orders, prev30.orders),
      series: dailyMetric(sales, now, "orders"),
      format: whole,
    },
    {
      label: "Customers",
      value: whole(last30.customers),
      change: percentChange(last30.customers, prev30.customers),
      series: dailyMetric(sales, now, "customers"),
      format: whole,
    },
  ];
}

function periodsFor(sales: Sale[], now: number): SalesPeriod[] {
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

/** The seller's home page, from their real paid orders. */
export function LiveOverview() {
  const { isLoading, hasStore, sales, now, truncated } = useSellerSales();
  const { user } = useSession();
  const store = useQuery(api.stores.getMyStore);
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
      <HomeHeader
        name={user?.name}
        storeName={store?.name}
        storeSlug={store?.slug}
      />

      {hasSale || products === undefined ? null : (
        <SetupChecklist steps={steps} />
      )}
      {hasSale && payout && !bankAdded ? (
        <PayoutNudge earned={formatMoney(allTime.netMinor)} />
      ) : null}

      <KpiStrip kpis={kpisFor(sales, now)} now={now} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <SalesCard periods={periodsFor(sales, now)} />
        </div>
        <TopProducts products={topProducts(sales)} />
      </div>

      <SalesTable limit={10} sales={sales} />
      {truncated ? <TruncatedNote /> : null}
    </div>
  );
}
