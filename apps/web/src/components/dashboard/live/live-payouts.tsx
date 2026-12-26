"use client";

import {
  BankIcon as Landmark,
  ArrowClockwiseIcon as RefreshCw,
} from "@phosphor-icons/react/ssr";
import { useAction } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useCallback, useEffect, useState } from "react";
import { AnimatedIcon } from "@/components/ui/animated-icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { IconTile } from "@/components/ui/icon-tile";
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
import { isCurrency, rulesFor } from "../../../../convex/lib/fees";

type Summary = FunctionReturnType<typeof api.dashboard.getMyPayoutSummary>;

const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

type StatusVariant = "success" | "destructive" | "warning" | "secondary";

const STATUS_LABELS: Record<string, { label: string; variant: StatusVariant }> =
  {
    completed: { label: "Paid", variant: "success" },
    paid: { label: "Paid", variant: "success" },
    failed: { label: "Failed", variant: "destructive" },
    pending: { label: "Pending", variant: "warning" },
    processing: { label: "On its way", variant: "warning" },
  };

type Connected = Extract<Summary, { connected: true }>;

interface Row {
  availableMinor: number;
  currency: string;
  paidOutMinor: number;
  pendingMinor: number;
}

/**
 * Balance and payouts for each currency that has any money. The one with the
 * most still to pay out comes first, by rough exchange rates, and what's been
 * paid out already only settles a tie.
 * With no money at all it's one row of zero dollars.
 */
export function moneyByCurrency({
  balances,
  paidOut,
}: Pick<Connected, "balances" | "paidOut">) {
  const currencies = new Set([
    "USD",
    ...balances.map((balance) => balance.currency),
    ...paidOut.map((total) => total.currency),
  ]);
  const rows = [...currencies].map((currency) => {
    const balance = balances.find((row) => row.currency === currency);
    return {
      availableMinor: balance?.availableMinor ?? 0,
      currency,
      paidOutMinor:
        paidOut.find((total) => total.currency === currency)?.amountMinor ?? 0,
      pendingMinor: balance?.pendingMinor ?? 0,
    };
  });
  const used = rows.filter(
    (row) => row.availableMinor || row.pendingMinor || row.paidOutMinor
  );
  const inDollars = (minor: number, currency: string) =>
    minor / (isCurrency(currency) ? rulesFor(currency).perDollar : 1);
  const held = ({ availableMinor, currency, pendingMinor }: Row) =>
    inDollars(availableMinor + pendingMinor, currency);
  const paid = ({ currency, paidOutMinor }: Row) =>
    inDollars(paidOutMinor, currency);
  return used.length > 0
    ? used.sort((x, y) => held(y) - held(x) || paid(y) - paid(x))
    : rows.slice(0, 1);
}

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
      <div aria-busy className="flex flex-col gap-6">
        <span className="sr-only" role="status">
          Loading your balance…
        </span>
        <Skeleton className="h-36" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (error && !summary) {
    return (
      <Card className="flex flex-col items-start gap-3" role="alert">
        <p className="text-foreground font-medium text-pretty">
          We couldn’t reach Bachs for your balance.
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

  const [main, ...others] = moneyByCurrency(summary);
  const usableBanks = summary.banks.filter((bank) => bank.isUsable);

  return (
    <div className="flex flex-col gap-6">
      <Card className="flex flex-col gap-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <p className="text-body-sm text-muted-foreground">Available</p>
            <p className="text-metric-xl tabular-nums">
              {formatMoney(main.availableMinor, main.currency)}
            </p>
            <p className="text-caption text-muted-foreground text-pretty">
              Settled and ready to pay out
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
        <dl className="border-border grid gap-6 border-t pt-5 sm:grid-cols-3">
          <div className="flex flex-col gap-1">
            <dt className="text-body-sm text-muted-foreground">Pending</dt>
            <dd className="text-title-2 tabular-nums">
              {formatMoney(main.pendingMinor, main.currency)}
            </dd>
            <dd className="text-caption text-muted-foreground">
              Paid by buyers, not settled yet
            </dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="text-body-sm text-muted-foreground">Paid out</dt>
            <dd className="text-title-2 tabular-nums">
              {formatMoney(main.paidOutMinor, main.currency)}
            </dd>
            <dd className="text-caption text-muted-foreground">
              {summary.paidOutComplete
                ? "Sent to your bank, all time"
                : "Sent to your bank, latest 5,000 payouts"}
            </dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="text-body-sm text-muted-foreground">Banks</dt>
            <dd className="text-title-2 tabular-nums">
              {usableBanks.length.toLocaleString()}
            </dd>
            <dd className="text-caption text-muted-foreground">
              {usableBanks.length ? "Ready for payouts" : "None added yet"}
            </dd>
          </div>
        </dl>
      </Card>

      {error ? (
        <p
          className="bg-danger-subtle text-danger rounded-lg px-4 py-3 text-sm text-pretty"
          role="alert"
        >
          We couldn’t refresh from Bachs, so these numbers may be out of date.
          Try Refresh again in a moment.
        </p>
      ) : null}

      {others.length > 0 ? (
        <p className="text-muted-foreground text-sm text-pretty">
          In other currencies:{" "}
          {others
            .map(
              (b) =>
                `${formatMoney(b.availableMinor, b.currency)} available, ${formatMoney(b.pendingMinor, b.currency)} pending, ${formatMoney(b.paidOutMinor, b.currency)} paid out`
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
                    className="text-muted-foreground size-4 shrink-0"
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
            <p className="text-muted-foreground text-xs text-pretty">
              Your 50 most recent payouts.
            </p>
          ) : null}
        </div>
        {summary.payouts.length === 0 ? (
          <p className="text-muted-foreground px-5 py-10 text-center text-sm text-pretty">
            No payouts yet. Your earnings stay in your Bachs balance until a
            payout sends them to your bank.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-border/30 hover:bg-transparent">
                  <TableHead className="h-11">Date</TableHead>
                  <TableHead className="h-11">Bank</TableHead>
                  <TableHead className="h-11">Status</TableHead>
                  <TableHead className="h-11 text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {summary.payouts.map((payout) => {
                  const status = STATUS_LABELS[payout.status] ?? {
                    label: payout.status,
                    variant: "secondary" as const,
                  };
                  return (
                    <TableRow className="border-border/20" key={payout.id}>
                      <TableCell className="py-3 whitespace-nowrap">
                        <span className="flex items-center gap-3">
                          <IconTile icon={Landmark} tone="green" />
                          {payout.createdAt
                            ? dateFormat.format(payout.createdAt)
                            : "—"}
                        </span>
                      </TableCell>
                      <TableCell className="text-muted-foreground py-3">
                        {payout.bank ?? "—"}
                      </TableCell>
                      <TableCell className="py-3">
                        <Badge variant={status.variant}>{status.label}</Badge>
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
