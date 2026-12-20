/** One bucket of a chart: a day or a month, matched across ranges by `key`. */
export interface ChartDatum {
  /** Stable id of the bucket, such as an ISO date or "2026-11". */
  key: string;
  /** What the axis and tooltip show, such as "Dec 6". */
  label: string;
  /** In major units for money. Null means no data and breaks a line. */
  value: number | null;
}

/** A signature that changes only when the data does, not when the chart resizes. */
export function dataSignature(
  data: ChartDatum[],
  extra: Array<number | null> = []
) {
  return `${data.map((d) => `${d.key}:${d.value ?? "_"}`).join("|")}#${extra.join(",")}`;
}
