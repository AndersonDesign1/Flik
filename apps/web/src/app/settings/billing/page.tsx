"use client";

import { useQuery } from "convex/react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useNow } from "@/hooks/use-now";
import {
  formatMoney,
  startOfLastDays,
  totalsBetween,
} from "@/lib/seller-stats";
import { api } from "../../../../convex/_generated/api";

/** Kept in step with STARTER_FEE_RATE in convex/lib/bachs.ts. */
const STARTER_FEE_PERCENT = 7;

function SectionHeading({ text, title }: { text: string; title: string }) {
  return (
    <div className="flex flex-col gap-1">
      <h2 className="text-title-3">{title}</h2>
      <p className="text-body-sm text-muted-foreground text-pretty">{text}</p>
    </div>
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

  // No upper bound, so a sale that lands while the page is open counts.
  const month = totalsBetween(
    result.sales,
    startOfLastDays(now, 30),
    Number.POSITIVE_INFINITY
  );
  const allTime = totalsBetween(result.sales, 0, Number.POSITIVE_INFINITY);
  const rows = [
    { label: "Last 30 days", totals: month },
    { label: "All time", totals: allTime },
  ];

  return (
    <Card className="flex flex-col gap-5">
      <SectionHeading
        text="Flik takes its fee from each sale before your share goes to your balance."
        title="Fees on your sales"
      />
      <dl className="grid gap-5 sm:grid-cols-2">
        {rows.map(({ label, totals }) => (
          <div className="flex flex-col gap-1" key={label}>
            <dt className="text-body-sm text-muted-foreground">{label}</dt>
            <dd className="text-title-2 tabular-nums">
              {formatMoney(totals.feeMinor)}
            </dd>
            <dd className="text-caption text-muted-foreground">
              On {formatMoney(totals.revenueMinor)} across {totals.orders}{" "}
              {totals.orders === 1 ? "sale" : "sales"}
            </dd>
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

/** Your plan and what Flik charges. Nothing here takes a card yet. */
export default function BillingPage() {
  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <Card className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <p className="text-body-sm text-muted-foreground">Your plan</p>
          <h2 className="text-title-2">Starter</h2>
          <p className="text-body-sm text-muted-foreground text-pretty">
            No monthly fee. Flik keeps {STARTER_FEE_PERCENT}% of each sale.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/pricing">Compare plans</Link>
        </Button>
      </Card>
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
