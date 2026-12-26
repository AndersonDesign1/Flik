"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import type { ChartValueKind } from "./format";
import { formatChartValue } from "./format";
import { summarize } from "./scale";

interface ChartSummaryProps {
  className?: string;
  currency?: string;
  /** Changes when the data changes; a change is announced to screen readers. */
  dataKey: string;
  kind?: ChartValueKind;
  labels: string[];
  values: Array<number | null>;
}

/** Room the one-line summary takes under a chart, gap included. */
export const SUMMARY_SPACE = 24;

const MONTH_ONLY = /^[A-Z][a-z]{2}(?: \d{4})?$/u;

/** "in Dec" for a month on its own, "on Dec 6" for a day. */
function when(label: string | undefined) {
  return MONTH_ONLY.test(label ?? "") ? `in ${label}` : `on ${label}`;
}

/**
 * "Peak $338.00 on Dec 6, low $12.00 on Dec 2, average $96.40." A low of
 * zero is left out: with sparse sales it only names the first empty day.
 */
export function summaryText(
  values: Array<number | null>,
  labels: string[],
  kind: ChartValueKind = "money",
  currency?: string
) {
  const stats = summarize(values);
  if (!stats) {
    return "No values for this period.";
  }
  const peak = `Peak ${formatChartValue(values[stats.peak], "full", kind, currency)} ${when(labels[stats.peak])}`;
  if (stats.count === 1) {
    return `${peak}.`;
  }
  const average = `average ${formatChartValue(stats.average, "full", kind, currency)}`;
  if (values[stats.low] === 0) {
    return `${peak}, ${average}.`;
  }
  const low = `low ${formatChartValue(values[stats.low], "full", kind, currency)} ${when(labels[stats.low])}`;
  return `${peak}, ${low}, ${average}.`;
}

/**
 * The chart in words: peak, low and average, shown under the chart. When
 * the data changes, a polite live region says what the chart now shows,
 * since motion alone is not enough.
 */
export function ChartSummary({
  className,
  currency,
  dataKey,
  kind = "money",
  labels,
  values,
}: ChartSummaryProps) {
  const text = summaryText(values, labels, kind, currency);
  const [announcement, setAnnouncement] = useState("");
  const shown = `${currency} ${dataKey}`;
  const lastShown = useRef(shown);

  useEffect(() => {
    if (lastShown.current === shown) {
      return;
    }
    lastShown.current = shown;
    const range =
      labels.length > 1 ? `Now showing ${labels[0]} to ${labels.at(-1)}. ` : "";
    setAnnouncement(`${range}${text}`);
  }, [labels, shown, text]);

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
