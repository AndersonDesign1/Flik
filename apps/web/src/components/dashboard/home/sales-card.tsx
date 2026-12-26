"use client";

import { parseAsStringLiteral, useQueryState } from "nuqs";
import type { ChartPoint } from "@/components/dashboard/overview-chart";
import { OverviewChart } from "@/components/dashboard/overview-chart";
import { Card } from "@/components/ui/card";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { formatMoney } from "@/lib/seller-stats";

export interface SalesPeriod {
  data: ChartPoint[];
  id: "30d" | "12m";
  label: string;
  partialNote: string;
  previous?: ChartPoint[];
  totalMinor: number;
}

/** The home page's sales line, with a 30 day and a 12 month view. */
export function SalesCard({
  currency,
  open = false,
  periods,
}: {
  currency?: string;
  /** Straight on the page, without a card around it. */
  open?: boolean;
  periods: SalesPeriod[];
}) {
  // In the URL, so a reload or a shared link keeps the 12 month view.
  const [id, setId] = useQueryState(
    "period",
    parseAsStringLiteral(["30d", "12m"] as const)
      .withDefault("30d")
      .withOptions({ history: "replace" })
  );
  const period = periods.find((p) => p.id === id) ?? periods[0];
  if (!period) {
    return null;
  }

  const Frame = open ? "section" : Card;
  return (
    <Frame className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="text-title-2">Sales</h2>
          <p className="text-metric tabular-nums">
            {formatMoney(period.totalMinor, currency)}
          </p>
        </div>
        <SegmentedControl
          label="Period"
          onChange={(value) => setId(value === "30d" ? null : value)}
          options={periods.map((option) => ({
            label: option.label,
            value: option.id,
          }))}
          value={id}
        />
      </div>
      <OverviewChart
        currency={currency}
        data={period.data}
        partialLast
        partialNote={period.partialNote}
        previous={period.previous}
      />
    </Frame>
  );
}
