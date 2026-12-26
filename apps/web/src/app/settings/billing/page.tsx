"use client";

import { useQuery } from "convex/react";
import Link from "next/link";
import { Fragment } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useNow } from "@/hooks/use-now";
import {
  currenciesOf,
  formatMoney,
  salesIn,
  startOfLastDays,
  totalsBetween,
} from "@/lib/seller-stats";
import { api } from "../../../../convex/_generated/api";
import type { Currency } from "../../../../convex/lib/fees";
import {
  CURRENCIES,
  FEE_WINDOW_MS,
  FEES,
  feeLevelFor,
} from "../../../../convex/lib/fees";

function SectionHeading({ text, title }: { text: string; title: string }) {
  return (
    <div className="flex flex-col gap-1">
      <h2 className="text-title-3">{title}</h2>
      <p className="text-body-sm text-muted-foreground text-pretty">{text}</p>
    </div>
  );
}

const FEE_NAMES: Record<Currency, string> = {
  NGN: "Your fee on naira sales",
  USD: "Your fee on dollar sales",
};

/** The fee on the next sale in each currency, and how far off a lower one is. */
function FeeCard() {
  const result = useQuery(api.dashboard.listMySales);
  const now = useNow();

  if (result === undefined) {
    return <Skeleton className="h-56" />;
  }

  return (
    <Card className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <SectionHeading
          text="You pay when something sells, and less as you sell more."
          title="No monthly fee"
        />
        <Button asChild variant="outline">
          <Link href="/pricing">See pricing</Link>
        </Button>
      </div>
      <dl className="grid gap-5 sm:grid-cols-2">
        {CURRENCIES.map((currency) => {
          // The same 30 days checkout counts, in this currency only, so this
          // is the fee it will charge.
          const { revenueMinor } = totalsBetween(
            salesIn(result.sales, currency),
            now - FEE_WINDOW_MS,
            Number.POSITIVE_INFINITY
          );
          const { fixedMinor, levels } = FEES[currency];
          const next = levels.find(({ from }) => from > revenueMinor);
          return (
            <div className="flex flex-col gap-1" key={currency}>
              <dt className="text-body-sm text-muted-foreground">
                {FEE_NAMES[currency]}
              </dt>
              <dd className="text-title-2 tabular-nums">
                {feeLevelFor(revenueMinor, currency).percent}% +{" "}
                {formatMoney(fixedMinor, currency)}
              </dd>
              <dd className="text-caption text-muted-foreground text-pretty tabular-nums">
                {next
                  ? `Sell ${formatMoney(next.from - revenueMinor, currency)} more within 30 days and it drops to ${next.percent}%.`
                  : "This is the lowest fee."}
                {currency === "NGN"
                  ? ` Sales under ${formatMoney(FEES.NGN.fixedFromMinor, "NGN")} don’t pay the ${formatMoney(fixedMinor, "NGN")}.`
                  : null}
              </dd>
            </div>
          );
        })}
      </dl>
    </Card>
  );
}

/** What a seller paid Flik in fees over the last 30 days and all time. */
function FeesCard() {
  const result = useQuery(api.dashboard.listMySales);
  const now = useNow();

  if (result === undefined) {
    return <Skeleton className="h-40" />;
  }
  if (!result.hasStore) {
    return null;
  }

  const currencies = currenciesOf(result.sales);
  // No upper bound, so a sale that lands while the page is open counts.
  const since = (from: number) =>
    (currencies.length > 0 ? currencies : ["USD"]).map((currency) => ({
      currency,
      totals: totalsBetween(
        salesIn(result.sales, currency),
        from,
        Number.POSITIVE_INFINITY
      ),
    }));
  const rows = [
    { byCurrency: since(startOfLastDays(now, 30)), label: "Last 30 days" },
    { byCurrency: since(0), label: "All time" },
  ];

  return (
    <Card className="flex flex-col gap-5">
      <SectionHeading
        text="Flik takes its fee from each sale before your share goes to your balance."
        title="Fees on your sales"
      />
      <dl className="grid gap-5 sm:grid-cols-2">
        {rows.map(({ byCurrency, label }) => (
          <div className="flex flex-col gap-1" key={label}>
            <dt className="text-body-sm text-muted-foreground">{label}</dt>
            {byCurrency.map(({ currency, totals }) => (
              <Fragment key={currency}>
                <dd className="text-title-2 tabular-nums [dd+&]:pt-3">
                  {formatMoney(totals.feeMinor, currency)}
                </dd>
                <dd className="text-caption text-muted-foreground">
                  On {formatMoney(totals.revenueMinor, currency)} across{" "}
                  {totals.orders} {totals.orders === 1 ? "sale" : "sales"}
                </dd>
              </Fragment>
            ))}
          </div>
        ))}
      </dl>
      {result.truncated ? (
        <p className="text-caption text-muted-foreground text-pretty">
          These totals count your latest 1,000 sales, so both may be low.
        </p>
      ) : null}
    </Card>
  );
}

/** What Flik charges. There's nothing to subscribe to, so it takes no card. */
export default function BillingPage() {
  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <FeeCard />
      <FeesCard />
      <Card className="flex flex-wrap items-center justify-between gap-4">
        <SectionHeading
          text="Every order you paid for, with what it cost, is in Purchases."
          title="Your orders"
        />
        <Button asChild variant="outline">
          <Link href="/buy/purchases">Open purchases</Link>
        </Button>
      </Card>
    </div>
  );
}
