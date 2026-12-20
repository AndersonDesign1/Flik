"use client";

import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import {
  MoneyIcon as Banknote,
  CreditCardIcon as CreditCard,
  DotsThreeIcon as MoreHorizontal,
  PlusIcon as Plus,
  TrendUpIcon as TrendingUp,
  WalletIcon as Wallet,
} from "@phosphor-icons/react/ssr";
import { useState } from "react";
import { MonthlyEarningsCard } from "@/components/dashboard/payouts/monthly-earnings-card";
import { PaymentMethodsCard } from "@/components/dashboard/payouts/payment-methods-card";
import { TransactionDetail } from "@/components/dashboard/payouts/transaction-detail";
import { MetricCard } from "@/components/shared/metric-card";
import type { StatusType } from "@/components/shared/status-config";
import { statusConfig } from "@/components/shared/status-config";
import { TableToolbar } from "@/components/shared/table-toolbar";
import { AnimatedIcon } from "@/components/ui/animated-icon";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { PayoutsData } from "@/lib/data";
import { cn } from "@/lib/utils";

// Icon map for server-sent icon names
const iconMap: Record<string, PhosphorIcon> = {
  Wallet,
  Banknote,
  TrendingUp,
  CreditCard,
};

interface PayoutsContentProps {
  data: PayoutsData;
}

export function PayoutsContent({ data }: PayoutsContentProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  return (
    <div className="flex h-full flex-1 flex-col space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-foreground text-lg font-semibold">Payouts</h2>
          <p className="text-muted-foreground text-sm">
            Manage your earnings and payouts.
          </p>
        </div>
        <Button className="h-9 gap-2" size="sm">
          <AnimatedIcon className="h-4 w-4" icon={Plus} movement="turn" />
          Request Payout
        </Button>
      </div>

      {/* Metrics Row */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {data.metrics.map((item) => (
          <MetricCard
            icon={iconMap[item.icon]}
            key={item.title}
            primary={item.primary}
            subtext={item.subtext}
            title={item.title}
            trend={item.trend}
            trendUp={item.trendUp}
            value={item.value}
          />
        ))}
      </div>

      {/* Earnings Stats + Payment Methods */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <MonthlyEarningsCard
          totalEarnings={data.monthlyEarnings?.totalEarnings ?? "$0"}
          trend={data.monthlyEarnings?.trend}
          trendLabel={data.monthlyEarnings?.trendLabel}
          weeks={data.monthlyEarnings?.weeks ?? []}
        />
        <PaymentMethodsCard
          methods={data.paymentMethods}
          totalValue={data.paymentMethodsTotalValue}
          trend={data.paymentMethodsTrend}
        />
      </div>

      {/* Transactions Table */}
      <div className="border-border/40 bg-surface-1 flex-1 overflow-hidden rounded-xl border">
        <TableToolbar title="Transaction History" />

        <Table>
          <TableHeader>
            <TableRow className="border-border/30 hover:bg-transparent">
              <TableHead className="h-11 text-xs font-medium">ID</TableHead>
              <TableHead className="h-11 text-xs font-medium">Method</TableHead>
              <TableHead className="h-11 text-xs font-medium">
                Account
              </TableHead>
              <TableHead className="h-11 text-right text-xs font-medium">
                Amount
              </TableHead>
              <TableHead className="h-11 text-xs font-medium">Status</TableHead>
              <TableHead className="h-11 text-xs font-medium">Date</TableHead>
              <TableHead className="h-11 text-right text-xs font-medium">
                Action
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.transactions.map((tx) => {
              const status = statusConfig[tx.status as StatusType];
              return (
                <TableRow
                  className="border-border/20 hover:bg-muted/50 cursor-pointer transition-colors"
                  key={tx.id}
                  onClick={() => setSelectedId(tx.id)}
                >
                  <TableCell className="py-4 font-medium">{tx.id}</TableCell>
                  <TableCell className="py-4">{tx.method}</TableCell>
                  <TableCell className="text-muted-foreground py-4 font-mono text-xs">
                    {tx.account}
                  </TableCell>
                  <TableCell className="py-4 text-right font-semibold text-emerald-600 tabular-nums dark:text-emerald-400">
                    {tx.amount}
                  </TableCell>
                  <TableCell className="py-4">
                    <span
                      className={cn(
                        "inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium",
                        status.bg,
                        status.text,
                        status.border
                      )}
                    >
                      {tx.status}
                    </span>
                  </TableCell>
                  <TableCell className="py-4">
                    <span className="text-foreground">{tx.date}</span>
                    <span className="text-muted-foreground ml-1.5 text-xs">
                      {tx.time}
                    </span>
                  </TableCell>
                  <TableCell className="py-4 text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          className="text-muted-foreground hover:text-foreground h-8 w-8"
                          onClick={(e) => e.stopPropagation()}
                          size="icon"
                          variant="ghost"
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedId(tx.id);
                          }}
                        >
                          View details
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={(e) => e.stopPropagation()}>
                          Download receipt
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {/* Sheet for Transaction Detail */}
      <Sheet
        onOpenChange={(open) => !open && setSelectedId(null)}
        open={!!selectedId}
      >
        <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
          {selectedId ? (
            <TransactionDetail
              transaction={
                data.transactions.find((tx) => tx.id === selectedId) ?? {
                  id: selectedId,
                  amount: "$0",
                  date: "-",
                  time: "-",
                  method: "-",
                  account: "-",
                  status: "Pending",
                }
              }
            />
          ) : null}
        </SheetContent>
      </Sheet>
    </div>
  );
}
