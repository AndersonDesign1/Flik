import { bisectLeft } from "d3-array";

/**
 * Pure layout maths for the chart kit: nice y steps, x label spacing and
 * nearest-point snapping. Kept free of React so it is unit-tested.
 */

const NICE_MULTIPLES = [1, 2, 2.5, 5, 10];

/** The smallest step of 1, 2, 2.5 or 5 × 10ⁿ that is at least `raw`. */
export function niceStep(raw: number) {
  if (!(raw > 0 && Number.isFinite(raw))) {
    return 1;
  }
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const fraction = raw / magnitude;
  // A small tolerance keeps float noise (2.0000000001) on the lower step.
  const multiple =
    NICE_MULTIPLES.find((m) => m >= fraction - 1e-9) ?? NICE_MULTIPLES.at(-1);
  return (multiple ?? 10) * magnitude;
}

export interface YScaleSpec {
  max: number;
  step: number;
  ticks: number[];
}

/** Headroom above the highest value, so the peak never touches the top. */
const HEADROOM = 1.04;

/** A zero-based domain on nice steps, with at most `steps` steps above zero. */
function scaleWithin(target: number, steps: number): YScaleSpec {
  const step = niceStep(target / steps);
  const count = Math.max(1, Math.ceil(target / step - 1e-9));
  const ticks = Array.from({ length: count + 1 }, (_, i) =>
    Number((i * step).toPrecision(12))
  );
  return { max: count * step, step, ticks };
}

/**
 * A zero-based y domain on a nice step, two or three hairlines tall. Three
 * are used only when they cut wasted space: a $10 peak tops out at $15, not
 * $20, so the bars fill the chart.
 */
export function niceYScale(dataMax: number, maxSteps = 2): YScaleSpec {
  const target = Math.max(dataMax, 0) * HEADROOM;
  if (target === 0) {
    return { max: 1, step: 1, ticks: [0, 1] };
  }
  const fewer = scaleWithin(target, maxSteps);
  const more = scaleWithin(target, maxSteps + 1);
  return more.max < fewer.max * 0.85 ? more : fewer;
}

/**
 * Keeps the current domain when the new data still fits it and fills more
 * than 60% of it, or when the new nice top is within 2%, so a refetch or a
 * small change moves only the data and not the axis.
 */
export function holdYScale(
  dataMax: number,
  current: YScaleSpec | null,
  maxSteps = 2
): YScaleSpec {
  const next = niceYScale(dataMax, maxSteps);
  if (!current) {
    return next;
  }
  const fits = dataMax <= current.max && dataMax >= current.max * 0.6;
  const close = Math.abs(next.max - current.max) / current.max < 0.02;
  return fits || close ? current : next;
}

/**
 * Which x labels to draw so they sit at least `minGap` pixels apart. The
 * first and last are always kept. `edgeGap` is the extra room a label needs
 * beside the first or last one when those hug the plot's edges, since a
 * hugged label sits half its width further in than a centred one.
 */
export function xLabelIndices(
  count: number,
  width: number,
  minGap = 64,
  edgeGap = 0
) {
  if (count <= 0) {
    return [];
  }
  if (count === 1) {
    return [0];
  }
  const last = count - 1;
  const fit = Math.max(2, Math.floor(width / minGap) + 1);
  const step = count <= fit ? 1 : Math.ceil(last / (fit - 1));
  const indices: number[] = [];
  for (let i = 0; i < last; i += step) {
    indices.push(i);
  }
  const edgeRoom = minGap + edgeGap;
  // Pixel distance between two indices. Multiplying before dividing, with a
  // small tolerance, keeps an exact fit (like 64px for a 64px gap) from
  // reading as 63.999… and dropping a label it shouldn't.
  const tooClose = (from: number, to: number) =>
    ((to - from) * width) / last < edgeRoom - 1e-6;
  while (indices.length > 1 && tooClose(0, indices[1])) {
    indices.splice(1, 1);
  }
  while (indices.length > 1 && tooClose(indices.at(-1) ?? 0, last)) {
    indices.pop();
  }
  indices.push(last);
  return indices;
}

/**
 * The index of the point nearest `px` among sorted `xs`, or -1 when the
 * nearest one is further than `maxDistance` pixels away.
 */
export function nearestIndex(xs: number[], px: number, maxDistance = 40) {
  if (xs.length === 0) {
    return -1;
  }
  const i = bisectLeft(xs, px);
  let best = -1;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const candidate of [i - 1, i]) {
    if (candidate < 0 || candidate >= xs.length) {
      continue;
    }
    const distance = Math.abs(xs[candidate] - px);
    if (distance < bestDistance) {
      best = candidate;
      bestDistance = distance;
    }
  }
  return bestDistance <= maxDistance ? best : -1;
}

/** Peak, low and average of the values that exist, or null if none do. */
export function summarize(values: Array<number | null>) {
  let peak = -1;
  let low = -1;
  let sum = 0;
  let count = 0;
  values.forEach((value, index) => {
    if (value === null || Number.isNaN(value)) {
      return;
    }
    if (peak === -1 || value > (values[peak] ?? 0)) {
      peak = index;
    }
    if (low === -1 || value < (values[low] ?? 0)) {
      low = index;
    }
    sum += value;
    count += 1;
  });
  if (count === 0) {
    return null;
  }
  return { average: sum / count, count, low, peak };
}
