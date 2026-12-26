"use client";

import { useQuery } from "convex/react";
import Link from "next/link";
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
import { feeLevelFor, feesFor, tallyOf } from "../../../../convex/lib/fees";

function SectionHeading({ text, title }: { text: string; title: string }) {
  return (
    <div className="flex flex-col gap-1">
      <h2 className="text-title-3">{title}</h2>
      <p className="text-body-sm text-muted-foreground text-pretty">{text}</p>
    </div>
  );
}

/** One row for each way customers pay, in a currency that's paid that way. */
const FEE_ROWS: { currency: Currency; name: string }[] = [
  { currency: "NGN", name: "On naira sales" },
  { currency: "USD", name: "On card sales" },
  { currency: "KES", name: "On mobile money sales" },
];

/** The fee on the next sale for each way to pay, and how far off a lower one is. */
function FeeCard() {
  const sold = useQuery(api.payments.mySalesForFee);

  if (sold === undefined) {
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
      <dl className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {FEE_ROWS.map(({ currency, name }) => {
          const tally = tallyOf(currency);
          const soldMinor = sold[tally];
          const { fixedFromMinor, fixedMinor, levels } = feesFor(currency);
          const next = levels.find(({ from }) => from > soldMinor);
          return (
            <div className="flex flex-col gap-1" key={currency}>
              <dt className="text-body-sm text-muted-foreground">{name}</dt>
              <dd className="text-title-2 tabular-nums">
                {feeLevelFor(soldMinor, currency).percent}%
                {fixedMinor > 0
                  ? ` + ${formatMoney(fixedMinor, currency)}`
                  : null}
              </dd>
              <dd className="text-caption text-muted-foreground text-pretty tabular-nums">
                {next
                  ? `You’ve sold ${formatMoney(soldMinor, tally)}${tally === "USD" ? " outside naira" : ""} in the last 30 days. At ${formatMoney(next.from, tally)} it drops to ${next.percent}%.`
                  : "This is the lowest fee."}
                {fixedFromMinor > 0
                  ? ` Sales under ${formatMoney(fixedFromMinor, currency)} don’t pay the ${formatMoney(fixedMinor, currency)}.`
                  : null}
                {currency === "USD"
                  ? " In pounds, euros and other card currencies, the fixed part is 0.50 of that currency."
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
          <div className="flex flex-col gap-2" key={label}>
            <dt className="text-body-sm text-muted-foreground">{label}</dt>
            {byCurrency.map(({ currency, totals }) => (
              <dd className="flex flex-col gap-1" key={currency}>
                <span className="text-title-2 tabular-nums">
                  {formatMoney(totals.feeMinor, currency)}
                </span>
                <span className="text-caption text-muted-foreground">
                  On {formatMoney(totals.revenueMinor, currency)} across{" "}
                  {totals.orders} {totals.orders === 1 ? "sale" : "sales"}
                </span>
              </dd>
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
