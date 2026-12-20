"use client";

import { ChartFrame } from "@/components/charts/chart-frame";
import { SUMMARY_SPACE } from "@/components/charts/chart-summary";
import { RevenueBars } from "@/components/charts/revenue-bars";
import type { ChartPoint } from "@/lib/data";

interface AnalyticsChartProps {
  data: ChartPoint[];
  /** Today's bar is still filling up: it is drawn hatched. */
  partialLast?: boolean;
}

const HEIGHT = 280;

/** Daily sales as bars, today's in violet. */
export function AnalyticsChart({
  data,
  partialLast = false,
}: AnalyticsChartProps) {
  const hasSales = data.some((point) => point.total > 0);
  return (
    <ChartFrame
      emptyMessage="No sales in this period yet."
      height={HEIGHT + SUMMARY_SPACE}
      state={hasSales ? "ready" : "empty"}
    >
      <RevenueBars
        data={data.map((point) => ({
          key: point.name,
          label: point.name,
          value: point.total,
        }))}
        height={HEIGHT}
        label="Daily sales"
        partialLast={partialLast}
      />
    </ChartFrame>
  );
}
