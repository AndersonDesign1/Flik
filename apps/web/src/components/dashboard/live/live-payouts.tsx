"use client";

import {
  MoneyIcon as Banknote,
  ClockIcon as Clock,
  BankIcon as Landmark,
  ArrowClockwiseIcon as RefreshCw,
  WalletIcon as Wallet,
} from "@phosphor-icons/react/ssr";
import { useAction } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useCallback, useEffect, useState } from "react";
import { MetricCard } from "@/components/shared/metric-card";
import { AnimatedIcon } from "@/components/ui/animated-icon";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatMoney } from "@/lib/seller-stats";
import { cn } from "@/lib/utils";
import { api } from "../../../../convex/_generated/api";

type Summary = FunctionReturnType<typeof api.dashboard.getMyPayoutSummary>;

const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

const STATUS_LABELS: Record<string, { label: string; className: string }> = {
  completed: { label: "Paid", className: "text-accent-teal" },
  paid: { label: "Paid", className: "text-accent-teal" },
  failed: { label: "Failed", className: "text-error-red" },
  pending: { label: "Pending", className: "text-amber-600" },
  processing: { label: "On its way", className: "text-amber-600" },
};

/** The seller's money as Bachs reports it: balance, banks and payouts. */
export function LivePayouts() {
  const getSummary = useAction(api.dashboard.getMyPayoutSummary);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [error, setError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(false);
    try {
      setSummary(await getSummary({}));
    } catch {
      setError(true);
    } finally {
      setIsLoading(false);
    }
  }, [getSummary]);

  useEffect(() => {
    load().catch(() => undefined);
  }, [load]);

  if (isLoading && !summary) {
    return (
      <div aria-busy className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <span className="sr-only" role="status">
          Loading your balance…
        </span>
        {["a", "b", "c", "d"].map((key) => (
          <Skeleton className="h-28 rounded-xl" key={key} />
        ))}
      </div>
    );
  }

  if (error && !summary) {
    return (
      <Card className="flex flex-col items-start gap-3" role="alert">
        <p className="text-foreground font-medium">
          We couldn't reach Bachs for your balance.
        </p>
        <Button onClick={load} variant="outline">
          <AnimatedIcon
            aria-hidden
            className="size-4"
            icon={RefreshCw}
            movement="spin"
          />
          Try again
        </Button>
      </Card>
    );
  }

  if (!summary?.connected) {
    // The setup card above explains how to connect.
    return null;
  }

  const usd = summary.balances.find((b) => b.currency === "USD") ?? {
    currency: "USD",
    availableMinor: 0,
    pendingMinor: 0,
  };
  const otherBalances = summary.balances.filter(
    (b) => b.currency !== "USD" && (b.availableMinor > 0 || b.pendingMinor > 0)
  );
  const paidOut =
    summary.paidOut.find((p) => p.currency === "USD")?.amountMinor ?? 0;
  const usableBanks = summary.banks.filter((bank) => bank.isUsable);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="text-foreground text-lg font-semibold">Payouts</h2>
          <p className="text-muted-foreground text-sm">
            Your earnings, held by Bachs until they go to your bank.
          </p>
        </div>
        <Button
          aria-busy={isLoading}
          disabled={isLoading}
          onClick={load}
          size="sm"
          variant="outline"
        >
          <RefreshCw
            aria-hidden
            className={cn("size-4", isLoading && "animate-spin")}
          />
          Refresh
        </Button>
      </div>

      {error ? (
        <p
          className="text-error-red border-error-red/30 bg-error-red/5 rounded-lg border px-4 py-3 text-sm"
          role="alert"
        >
          We couldn't refresh from Bachs, so these numbers may be out of date.
          Try Refresh again in a moment.
        </p>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          icon={Wallet}
          primary
          subtext="Settled and ready to pay out"
          title="Available"
          value={formatMoney(usd.availableMinor, "USD")}
        />
        <MetricCard
          icon={Clock}
          subtext="Paid by buyers, not settled yet"
          title="Pending"
          value={formatMoney(usd.pendingMinor, "USD")}
        />
        <MetricCard
          icon={Banknote}
          subtext={
            summary.paidOutComplete
              ? "Sent to your bank, all time"
              : "Sent to your bank, latest 5,000 payouts"
          }
          title="Paid out"
          value={formatMoney(paidOut, "USD")}
        />
        <MetricCard
          icon={Landmark}
          subtext={usableBanks.length ? "Ready for payouts" : "None added yet"}
          title="Banks"
          value={usableBanks.length.toLocaleString()}
        />
      </div>

      {otherBalances.length > 0 ? (
        <p className="text-muted-foreground text-sm">
          Also in your balance:{" "}
          {otherBalances
            .map(
              (b) =>
                `${formatMoney(b.availableMinor, b.currency)} available, ${formatMoney(b.pendingMinor, b.currency)} pending`
            )
            .join("; ")}
          .
        </p>
      ) : null}

      {summary.banks.length > 0 ? (
        <Card className="flex flex-col gap-3">
          <h3 className="text-foreground text-sm font-semibold">Your banks</h3>
          <ul className="flex flex-col gap-2">
            {summary.banks.map((bank) => (
              <li
                className="flex flex-wrap items-center justify-between gap-2 text-sm"
                key={bank.id}
              >
                <span className="text-foreground flex items-center gap-2">
                  <Landmark
                    aria-hidden
                    className="text-muted-foreground size-4"
                  />
                  {bank.label}
                  {bank.currency ? (
                    <span className="text-muted-foreground">
                      · {bank.currency}
                    </span>
                  ) : null}
                </span>
                <span className="text-muted-foreground text-xs">
                  {[
                    bank.isDefault ? "Default" : null,
                    bank.isUsable ? "Ready" : "Being checked",
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      <Card className="overflow-hidden p-0">
        <div className="border-border/30 flex flex-col gap-1 border-b px-5 py-4">
          <h3 className="text-foreground text-sm font-semibold">
            Payout history
          </h3>
          {summary.payouts.length >= 50 ? (
            <p className="text-muted-foreground text-xs">
              Your 50 most recent payouts.
            </p>
          ) : null}
        </div>
        {summary.payouts.length === 0 ? (
          <p className="text-muted-foreground px-5 py-10 text-center text-sm">
            No payouts yet. Your earnings stay in your Bachs balance until a
            payout sends them to your bank.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-border/30 hover:bg-transparent">
                  <TableHead className="h-11 text-xs font-medium">
                    Date
                  </TableHead>
                  <TableHead className="h-11 text-xs font-medium">
                    Bank
                  </TableHead>
                  <TableHead className="h-11 text-xs font-medium">
                    Status
                  </TableHead>
                  <TableHead className="h-11 text-right text-xs font-medium">
                    Amount
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {summary.payouts.map((payout) => {
                  const status = STATUS_LABELS[payout.status] ?? {
                    label: payout.status,
                    className: "text-muted-foreground",
                  };
                  return (
                    <TableRow className="border-border/20" key={payout.id}>
                      <TableCell className="py-3 whitespace-nowrap">
                        {payout.createdAt
                          ? dateFormat.format(payout.createdAt)
                          : "—"}
                      </TableCell>
                      <TableCell className="text-muted-foreground py-3">
                        {payout.bank ?? "—"}
                      </TableCell>
                      <TableCell
                        className={cn("py-3 font-medium", status.className)}
                      >
                        {status.label}
                      </TableCell>
                      <TableCell className="py-3 text-right font-semibold tabular-nums">
                        {formatMoney(payout.amountMinor, payout.currency)}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>
    </div>
  );
}
