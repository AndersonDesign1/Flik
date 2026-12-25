"use client";

import { useState } from "react";
import { HeroShelf } from "@/components/dashboard/home/hero-shelf";
import { KpiStrip } from "@/components/dashboard/home/kpi-strip";
import type { KpiPeriod } from "@/components/dashboard/home/metrics";
import { homeKpis, salesPeriods } from "@/components/dashboard/home/metrics";
import type { SalesPeriod } from "@/components/dashboard/home/sales-card";
import { OverviewChart } from "@/components/dashboard/overview-chart";
import type { GoodId } from "@/components/landing/goods";
import { ProductKindTile } from "@/components/shared/product-kind-tile";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SegmentedControl } from "@/components/ui/segmented-control";
import {
  formatMoney,
  orderNumber,
  startOfLastDays,
  topProducts,
} from "@/lib/seller-stats";
import { CATEGORY, NOW, SALES } from "./sample-sales";

const KPIS = homeKpis(SALES, NOW);
const PERIODS = salesPeriods(SALES, NOW);
const BEST = topProducts(SALES);
const LATEST = SALES.slice(-5).reverse();

const categoryOf = (id: string) => CATEGORY[id as GoodId];

const LOOKS = new Map(
  Object.entries(CATEGORY).map(([id, category]) => [id, { category }])
);

/** Overview as a seller finds it: the money and what made it, on a shelf. */
export function Overview() {
  const [days, setDays] = useState<KpiPeriod>(30);
  const [cameIn, ...others] = homeKpis(SALES, NOW, days);
  const recent = SALES.filter(
    (sale) => sale.paidAt >= startOfLastDays(NOW, days)
  );
  return (
    <>
      <HeroShelf
        best={topProducts(recent)}
        change={cameIn.change}
        days={days}
        heading="p"
        looks={LOOKS}
        name="Maya"
        onDays={(value) => setDays(Number(value) as KpiPeriod)}
        total={cameIn.value}
      />
      <div className="p-4 lg:p-8">
        <KpiStrip kpis={others} now={NOW} open />
      </div>
    </>
  );
}

/** Sales, earnings, orders and customers, each with a line to run along. */
export function Numbers() {
  return <KpiStrip kpis={KPIS} now={NOW} />;
}

/** The sales chart, by day or by month. */
export function SalesChart() {
  const [id, setId] = useState<SalesPeriod["id"]>("30d");
  const period = PERIODS.find((option) => option.id === id) ?? PERIODS[0];
  return (
    <Card className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <p className="text-title-3">Sales</p>
          <p className="text-metric tabular-nums">
            {formatMoney(period.totalMinor)}
          </p>
        </div>
        <SegmentedControl
          label="Period"
          onChange={setId}
          options={PERIODS.map((option) => ({
            label: option.label,
            value: option.id,
          }))}
          value={id}
        />
      </div>
      <OverviewChart
        data={period.data}
        partialLast
        partialNote={period.partialNote}
        previous={period.previous}
      />
    </Card>
  );
}

/** The latest orders, and what one of them came to. */
export function Orders() {
  const [open, setOpen] = useState(LATEST[0].orderId);
  const sale = LATEST.find(({ orderId }) => orderId === open) ?? LATEST[0];
  const sums = [
    ["Buyer paid", formatMoney(sale.amountMinor)],
    ["Flik fee", `−${formatMoney(sale.platformFeeMinor)}`],
    ["Your earnings", formatMoney(sale.amountMinor - sale.platformFeeMinor)],
  ];
  return (
    <div className="grid gap-4 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <Card className="flex flex-col gap-1" padding="none">
        <p className="text-title-3 px-5 pt-4 pb-1">Latest orders</p>
        <ul className="px-2 pb-2">
          {LATEST.map((order) => (
            <li key={order.orderId}>
              <Button
                aria-pressed={order.orderId === open}
                className="h-12 w-full justify-start gap-3"
                onClick={() => setOpen(order.orderId)}
                variant={order.orderId === open ? "secondary" : "ghost"}
              >
                <ProductKindTile
                  category={categoryOf(order.items[0].productId)}
                />
                <span className="min-w-0 flex-1 truncate text-start">
                  {order.items[0].name}
                </span>
                <span className="tabular-nums">
                  {formatMoney(order.amountMinor)}
                </span>
              </Button>
            </li>
          ))}
        </ul>
      </Card>
      <Card aria-live="polite" className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <p className="text-title-3">Order {orderNumber(sale.orderId)}</p>
          <p className="text-body-sm text-muted-foreground">
            Paid by {sale.buyerName}
          </p>
        </div>
        <dl className="divide-border divide-y">
          {sums.map(([label, value]) => (
            <div
              className="flex items-center justify-between gap-4 py-3 last:pb-0"
              key={label}
            >
              <dt className="text-body-sm text-muted-foreground">{label}</dt>
              <dd className="text-body-sm font-medium tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      </Card>
    </div>
  );
}

/** What sells, best first, each with a meter against the top one. */
export function BestSellers() {
  const top = BEST[0].revenueMinor;
  return (
    <Card className="flex flex-col gap-4">
      <p className="text-title-3">Top products</p>
      <ol className="flex flex-col gap-4">
        {BEST.map((product) => (
          <li className="flex items-center gap-3" key={product.productId}>
            <ProductKindTile category={categoryOf(product.productId)} />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <p className="text-body-sm flex justify-between gap-3">
                <span className="truncate font-medium">{product.name}</span>
                <span className="shrink-0 tabular-nums">
                  {formatMoney(product.revenueMinor)}
                  <span className="text-muted-foreground max-sm:hidden">
                    {" "}
                    · {product.unitsSold} sales
                  </span>
                </span>
              </p>
              <div
                aria-hidden
                className="bg-muted h-1 overflow-hidden rounded-full"
              >
                <div
                  className="bg-chart-1 h-full rounded-full"
                  style={{ width: `${(product.revenueMinor / top) * 100}%` }}
                />
              </div>
            </div>
          </li>
        ))}
      </ol>
    </Card>
  );
}
