"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import type { ChartValueKind } from "./format";
import { formatChartValue } from "./format";
import { summarize } from "./scale";

interface ChartSummaryProps {
  className?: string;
  /** Changes when the data changes; a change is announced to screen readers. */
  dataKey: string;
  kind?: ChartValueKind;
  labels: string[];
  values: Array<number | null>;
}

/** Room the one-line summary takes under a chart, gap included. */
export const SUMMARY_SPACE = 24;

/** "Peak $338.00 on Dec 6 · Low $12.00 on Dec 2 · Average $96.40". */
export function summaryText(
  values: Array<number | null>,
  labels: string[],
  kind: ChartValueKind = "money"
) {
  const stats = summarize(values);
  if (!stats) {
    return "No values for this period.";
  }
  const peak = `Peak ${formatChartValue(values[stats.peak], "full", kind)} on ${labels[stats.peak]}`;
  if (stats.count === 1) {
    return `${peak}.`;
  }
  const low = `low ${formatChartValue(values[stats.low], "full", kind)} on ${labels[stats.low]}`;
  const average = `average ${formatChartValue(stats.average, "full", kind)}`;
  return `${peak}, ${low}, ${average}.`;
}

/**
 * The chart in words: peak, low and average, shown under the chart. When
 * the data changes, a polite live region says what the chart now shows,
 * since motion alone is not enough.
 */
export function ChartSummary({
  className,
  dataKey,
  kind = "money",
  labels,
  values,
}: ChartSummaryProps) {
  const text = summaryText(values, labels, kind);
  const [announcement, setAnnouncement] = useState("");
  const lastKey = useRef(dataKey);

  useEffect(() => {
    if (lastKey.current === dataKey) {
      return;
    }
    lastKey.current = dataKey;
    const range =
      labels.length > 1 ? `Now showing ${labels[0]} to ${labels.at(-1)}. ` : "";
    setAnnouncement(`${range}${text}`);
  }, [dataKey, labels, text]);

  return (
    <>
      <p
        className={cn(
          "text-muted-foreground text-xs text-pretty tabular-nums",
          className
        )}
      >
        {text}
      </p>
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </>
  );
}
