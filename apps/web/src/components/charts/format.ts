import { timeFormat } from "d3-time-format";
import { formatMoney } from "@/lib/seller-stats";

/**
 * Number formatting for every chart in the kit. Chart values are in major
 * units (dollars), the way the dashboard series hold them; full amounts go
 * through the app's own `formatMoney`, which takes cents.
 */

export type ChartValueKind = "money" | "count";

/** Where the value is shown: axis (compact), full (tooltip), delta (signed). */
export type ChartValueMode = "axis" | "full";

const compactMoney = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  // Node's ICU pads "$40" to "$40.0" without a minimum, which broke hydration.
  minimumFractionDigits: 0,
  maximumFractionDigits: 1,
});

const compactCount = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
});

const fullCount = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 0,
});

const deltaPercent = new Intl.NumberFormat("en-US", {
  style: "percent",
  maximumFractionDigits: 1,
  signDisplay: "exceptZero",
});

/**
 * Formats a chart value. Axes get the compact form ("$1.2K"), tooltips the
 * full one with cents ("$1,234.50"). A missing value is an em dash.
 */
export function formatChartValue(
  value: number | null | undefined,
  mode: ChartValueMode = "full",
  kind: ChartValueKind = "money"
) {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return "—";
  }
  if (kind === "count") {
    return mode === "axis"
      ? compactCount.format(value)
      : fullCount.format(value);
  }
  if (mode === "axis") {
    return compactMoney.format(value);
  }
  return formatMoney(Math.round(value * 100));
}

/** Change from `previous` to `current` as a ratio, or null without a base. */
export function changeRatio(
  current: number | null | undefined,
  previous: number | null | undefined
) {
  if (
    current === null ||
    current === undefined ||
    previous === null ||
    previous === undefined ||
    previous === 0
  ) {
    return null;
  }
  return (current - previous) / Math.abs(previous);
}

/** A signed change: "+8.2%", "-5%", and "0%" (never "-0%"). */
export function formatChartDelta(ratio: number | null | undefined) {
  if (ratio === null || ratio === undefined || Number.isNaN(ratio)) {
    return "—";
  }
  // Round first so a drop that rounds to nothing never reads "-0%".
  const rounded = Math.round(ratio * 1000) / 1000;
  return deltaPercent.format(rounded === 0 ? 0 : rounded);
}

const shortDate = timeFormat("%b %-d");

/** "Dec 6", the one date format chart axes and tooltips use. */
export function formatChartDate(date: Date | number) {
  return shortDate(typeof date === "number" ? new Date(date) : date);
}
