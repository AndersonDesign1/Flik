import type { ChartValueKind } from "./format";
import { changeRatio, formatChartDelta, formatChartValue } from "./format";
import type { ChartDatum } from "./types";

export interface Readout {
  change: string | null;
  changeUp: boolean | null;
  compare: string | null;
  label: string;
  note: string | null;
  value: string;
}

interface ReadoutOptions {
  currency?: string;
  kind: ChartValueKind;
  /** Set for the open bucket, such as "So far today". */
  note?: string | null;
  previous?: number | null;
}

/** What the tooltip says for one point: value, last period and the change. */
export function readout(datum: ChartDatum, options: ReadoutOptions): Readout {
  const previous = options.previous ?? null;
  const ratio = changeRatio(datum.value, previous);
  let changeUp: boolean | null = null;
  if (ratio !== null && Math.abs(ratio) >= 0.0005) {
    changeUp = ratio > 0;
  }
  return {
    change: previous === null ? null : formatChartDelta(ratio),
    changeUp,
    compare:
      previous === null
        ? null
        : formatChartValue(previous, "full", options.kind, options.currency),
    label: datum.label,
    note: options.note ?? null,
    value: formatChartValue(
      datum.value,
      "full",
      options.kind,
      options.currency
    ),
  };
}

/** The same readout as one sentence for screen readers. */
export function describeReadout(r: Readout) {
  const compare = r.compare ? `, vs ${r.compare} (${r.change})` : "";
  const note = r.note ? `, ${r.note.toLowerCase()}` : "";
  return `${r.label}: ${r.value}${compare}${note}`;
}
