"use client";

import {
  WarningCircleIcon as AlertCircle,
  DownloadSimpleIcon as ArrowDownToLine,
  CalendarBlankIcon as Calendar,
  CheckCircleIcon as CheckCircle2,
  ClockIcon as Clock,
  CreditCardIcon as CreditCard,
  XCircleIcon as XCircle,
} from "@phosphor-icons/react/ssr";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface PayoutTransaction {
  account: string;
  amount: string;
  date: string;
  id: string;
  method: string;
  referenceId?: string;
  status: string;
  time: string;
}

interface TransactionDetailProps {
  transaction: PayoutTransaction;
}

const statusConfig = {
  Completed: {
    bg: "bg-emerald-50 dark:bg-emerald-500/10",
    text: "text-emerald-600 dark:text-emerald-400",
    border: "border-emerald-200 dark:border-emerald-500/20",
    icon: CheckCircle2,
  },
  Failed: {
    bg: "bg-red-50 dark:bg-red-500/10",
    text: "text-red-600 dark:text-red-400",
    border: "border-red-200 dark:border-red-500/20",
    icon: XCircle,
  },
  Pending: {
    bg: "bg-amber-50 dark:bg-amber-500/10",
    text: "text-amber-600 dark:text-amber-400",
    border: "border-amber-200 dark:border-amber-500/20",
    icon: Clock,
  },
};

export function TransactionDetail({ transaction }: TransactionDetailProps) {
  const statusKey = transaction.status as keyof typeof statusConfig;
  const status = statusConfig[statusKey] ?? statusConfig.Pending;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="border-border/40 flex-shrink-0 border-b pb-6">
        <h2 className="text-foreground text-lg font-semibold tracking-tight">
          Payout Details
        </h2>
        <div className="mt-1 flex items-center gap-2">
          <p className="text-muted-foreground text-sm">
            Transaction ID:{" "}
            <span className="text-foreground font-mono">{transaction.id}</span>
          </p>
          <span
            className={cn(
              "inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium",
              status.bg,
              status.text,
              status.border
            )}
          >
            {transaction.status}
          </span>
        </div>
      </div>

      <div className="flex-1 space-y-6 overflow-y-auto py-6">
        <div className="border-border/40 rounded-xl border bg-gradient-to-br from-emerald-50 to-emerald-100/50 p-5 dark:from-emerald-500/5 dark:to-emerald-500/10">
          <span className="text-sm font-medium text-emerald-600 dark:text-emerald-400">
            Payout Amount
          </span>
          <div className="mt-2 text-3xl font-bold tracking-tight text-emerald-700 tabular-nums dark:text-emerald-300">
            {transaction.amount}
          </div>
        </div>

        <div className="space-y-3">
          <h3 className="text-muted-foreground text-xs font-medium tracking-wider uppercase">
            Payment Details
          </h3>
          <div className="divide-border/40 border-border/40 bg-card divide-y rounded-xl border">
            <div className="flex items-center justify-between p-4">
              <div className="text-muted-foreground flex items-center gap-2.5">
                <CreditCard className="h-4 w-4" />
                <span className="text-sm">Method</span>
              </div>
              <span className="text-foreground text-sm font-medium">
                {transaction.method}
              </span>
            </div>
            <div className="flex items-center justify-between p-4">
              <div className="text-muted-foreground flex items-center gap-2.5">
                <CreditCard className="h-4 w-4" />
                <span className="text-sm">Account</span>
              </div>
              <span className="text-foreground font-mono text-sm font-medium">
                {transaction.account}
              </span>
            </div>
            <div className="flex items-center justify-between p-4">
              <div className="text-muted-foreground flex items-center gap-2.5">
                <Calendar className="h-4 w-4" />
                <span className="text-sm">Date</span>
              </div>
              <span className="text-foreground text-sm font-medium">
                {transaction.date}
              </span>
            </div>
            <div className="flex items-center justify-between p-4">
              <div className="text-muted-foreground flex items-center gap-2.5">
                <Clock className="h-4 w-4" />
                <span className="text-sm">Time</span>
              </div>
              <span className="text-foreground text-sm font-medium">
                {transaction.time}
              </span>
            </div>
          </div>
        </div>

        {transaction.referenceId ? (
          <div className="space-y-3">
            <h3 className="text-muted-foreground text-xs font-medium tracking-wider uppercase">
              Reference
            </h3>
            <div className="border-border/40 bg-card rounded-xl border p-4">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground text-sm">
                  Reference ID
                </span>
                <span className="text-foreground font-mono text-sm">
                  {transaction.referenceId}
                </span>
              </div>
            </div>
          </div>
        ) : null}
      </div>

      <div className="border-border/40 flex-shrink-0 space-y-3 border-t pt-6">
        <Button className="w-full gap-2" size="lg">
          <ArrowDownToLine className="h-4 w-4" />
          Download Receipt
        </Button>
        <Button className="w-full gap-2" size="lg" variant="outline">
          <AlertCircle className="h-4 w-4" />
          Report an Issue
        </Button>
      </div>
    </div>
  );
}
