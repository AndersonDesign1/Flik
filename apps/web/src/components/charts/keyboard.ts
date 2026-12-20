/**
 * Where a key press moves a chart's readout. `defined` lists the indices
 * that have a value; the readout only stops on those. Returns undefined
 * for keys the chart doesn't handle, and null to hide the readout.
 */
export function keyTarget(
  key: string,
  active: number | null,
  defined: number[]
): number | null | undefined {
  if (defined.length === 0) {
    return;
  }
  const last = defined.length - 1;
  const position =
    active === null ? last : Math.max(0, defined.indexOf(active));
  switch (key) {
    case "ArrowLeft":
      return defined[Math.max(0, position - 1)];
    case "ArrowRight":
      return defined[Math.min(last, position + 1)];
    case "Home":
      return defined[0];
    case "End":
      return defined[last];
    case "Escape":
      return null;
    default:
      return;
  }
}
