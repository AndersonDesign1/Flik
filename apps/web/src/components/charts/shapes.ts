/**
 * A bar with rounded top corners and a square base, drawn from its base.
 * Every height, zero included, uses the same commands, so bars change
 * height without changing shape.
 */
export function barPath(
  x: number,
  top: number,
  width: number,
  baseline: number,
  radius = 4
) {
  const height = Math.max(0, baseline - top);
  const r = Math.max(0, Math.min(radius, width / 2, height));
  const right = x + width;
  return [
    `M${x},${baseline}`,
    `V${top + r}`,
    `Q${x},${top} ${x + r},${top}`,
    `H${right - r}`,
    `Q${right},${top} ${right},${top + r}`,
    `V${baseline}`,
    "Z",
  ].join("");
}

/** Bars for days with no sales keep a 2px stub, so the day still reads. */
export const ZERO_STUB = 2;

/** The top of a bar, never closer than the stub to its baseline. */
export function barTop(y: number, baseline: number) {
  return Math.min(y, baseline - ZERO_STUB);
}
