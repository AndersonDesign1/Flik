"use client";

import { ChartFrame } from "@/components/charts/chart-frame";
import { SUMMARY_SPACE } from "@/components/charts/chart-summary";
import { TrendArea } from "@/components/charts/trend-area";

/** One point on a sales chart: its label and the total for it. */
export interface ChartPoint {
  name: string;
  total: number;
}

interface OverviewChartProps {
  currency?: string;
  data: ChartPoint[];
  /** The last bucket is still open (this month or today). */
  partialLast?: boolean;
  partialNote?: string;
  /** Last period, matched by position, drawn as a dashed gray line. */
  previous?: ChartPoint[];
}

const HEIGHT = 220;

/** The overview's featured sales line, with last period as a ghost. */
export function OverviewChart({
  currency,
  data,
  partialLast = false,
  partialNote,
  previous,
}: OverviewChartProps) {
  const hasSales = data.some((point) => point.total > 0);
  return (
    <ChartFrame
      emptyMessage="Your sales show up here after your first order."
      height={HEIGHT + SUMMARY_SPACE}
      state={hasSales ? "ready" : "empty"}
    >
      <TrendArea
        currency={currency}
        data={data.map((point) => ({
          key: point.name,
          label: point.name,
          value: point.total,
        }))}
        height={HEIGHT}
        label="Sales over time"
        partialLast={partialLast}
        partialNote={partialNote}
        previous={previous?.map((point) => point.total)}
        reveal="hero"
      />
    </ChartFrame>
  );
}
