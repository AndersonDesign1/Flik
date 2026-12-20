"use client";

import Link from "next/link";
import type { RingSegment } from "@/components/charts/payout-ring";
import { PayoutRing } from "@/components/charts/payout-ring";
import { Card } from "@/components/ui/card";

interface PayoutSummary {
  completed: { count: number; amount: number };
  failed: { count: number; amount: number };
  pending: { count: number; amount: number };
  processing: { count: number; amount: number };
}

interface PayoutStatusChartProps {
  data: PayoutSummary;
  showViewMore?: boolean;
}

export function PayoutStatusChart({
  data,
  showViewMore = true,
}: PayoutStatusChartProps) {
  const segments: RingSegment[] = [
    {
      amount: data.completed.amount,
      key: "completed",
      label: "Completed",
      tone: "success",
      value: data.completed.count,
    },
    {
      amount: data.processing.amount,
      key: "processing",
      label: "Processing",
      tone: "info",
      value: data.processing.count,
    },
    {
      amount: data.pending.amount,
      key: "pending",
      label: "Pending",
      tone: "warning",
      value: data.pending.count,
    },
    {
      amount: data.failed.amount,
      key: "failed",
      label: "Failed",
      tone: "danger",
      value: data.failed.count,
    },
  ];

  return (
    <Card className="overflow-hidden p-0">
      <div className="border-border/30 flex items-center justify-between border-b px-5 py-4">
        <div className="flex flex-col gap-0.5">
          <h3 className="text-foreground text-sm font-semibold">
            Payout Queue
          </h3>
          <p className="text-muted-foreground text-xs">
            Payout distribution by status
          </p>
        </div>
        {showViewMore ? (
          <Link
            className="text-muted-foreground hover:text-foreground text-xs font-medium"
            href="/admin/payouts"
          >
            View all →
          </Link>
        ) : null}
      </div>
      <div className="flex items-center p-5" style={{ minHeight: 220 }}>
        <PayoutRing
          centerLabel="On the way"
          centerValue={data.pending.amount + data.processing.amount}
          label="Payouts by status"
          segments={segments}
        />
      </div>
    </Card>
  );
}
