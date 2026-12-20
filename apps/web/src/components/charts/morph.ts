/**
 * Pure maths behind `useMorphPath`. Two sets of laid-out points are matched
 * by key (a date bucket), merged into one ordered list and given positions
 * in both layouts, so a range change moves each day to its new place
 * instead of pairing points by index.
 */

export interface PlotPoint {
  key: string;
  x: number;
  /** Null breaks the line. */
  y: number | null;
}

export interface MorphPoint {
  /** In the target layout; false for points that are leaving. */
  inTarget: boolean;
  key: string;
  x0: number;
  x1: number;
  y0: number | null;
  y1: number | null;
}

export interface AlignOptions {
  /**
   * Bars grow from and shrink to the baseline. Without it, points that
   * arrive or leave keep their value and slide in with their real shape.
   */
  baseline?: number;
}

/** Merges two ordered key lists, keeping the order both agree on. */
export function mergeKeys(a: string[], b: string[]) {
  const inA = new Set(a);
  const inB = new Set(b);
  const seen = new Set<string>();
  const out: string[] = [];
  const push = (key: string) => {
    if (!seen.has(key)) {
      seen.add(key);
      out.push(key);
    }
  };
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    const ka = a[i];
    const kb = b[j];
    if (ka !== undefined && seen.has(ka)) {
      i += 1;
    } else if (kb !== undefined && seen.has(kb)) {
      j += 1;
    } else if (ka !== undefined && ka === kb) {
      push(ka);
      i += 1;
      j += 1;
    } else if (ka !== undefined && !inB.has(ka)) {
      push(ka);
      i += 1;
    } else if (kb !== undefined && !inA.has(kb)) {
      push(kb);
      j += 1;
    } else if (ka === undefined) {
      push(kb as string);
      j += 1;
    } else {
      push(ka);
      i += 1;
    }
  }
  return out;
}

/** Median gap between consecutive known positions, in x per list slot. */
function slotSpacing(known: [number, number][]) {
  const gaps: number[] = [];
  for (let k = 1; k < known.length; k += 1) {
    const [p0, x0] = known[k - 1];
    const [p1, x1] = known[k];
    if (p1 !== p0) {
      gaps.push((x1 - x0) / (p1 - p0));
    }
  }
  if (gaps.length === 0) {
    return null;
  }
  gaps.sort((m, n) => m - n);
  return gaps[Math.floor(gaps.length / 2)];
}

/**
 * Fills in an x for every slot of the merged list. Slots the layout has
 * come from it; the rest are placed where they would sit on that layout's
 * spacing, between or beyond the known ones.
 */
function placeSlots(
  slots: number,
  known: [number, number][],
  fallbackSpacing: number
) {
  const xs = new Array<number>(slots);
  const spacing = slotSpacing(known) ?? fallbackSpacing;
  let k = 0;
  for (let p = 0; p < slots; p += 1) {
    while (k < known.length && known[k][0] < p) {
      k += 1;
    }
    const after = known[k];
    const before = known[k - 1];
    if (after && after[0] === p) {
      xs[p] = after[1];
    } else if (before && after) {
      const t = (p - before[0]) / (after[0] - before[0]);
      xs[p] = before[1] + (after[1] - before[1]) * t;
    } else if (before) {
      xs[p] = before[1] + (p - before[0]) * spacing;
    } else if (after) {
      xs[p] = after[1] - (after[0] - p) * spacing;
    } else {
      xs[p] = 0;
    }
  }
  return xs;
}

/** True when the two layouts share at least one key, so a morph means something. */
export function sharesKeys(from: PlotPoint[], to: PlotPoint[]) {
  const keys = new Set(from.map((p) => p.key));
  return to.some((p) => keys.has(p.key));
}

/**
 * Lines `from` (what is on screen) up with `to` (the new layout) by key.
 * Every key of either appears once, in order, with a position in both.
 */
export function alignPoints(
  from: PlotPoint[],
  to: PlotPoint[],
  options: AlignOptions = {}
): MorphPoint[] {
  const keys = mergeKeys(
    from.map((p) => p.key),
    to.map((p) => p.key)
  );
  const slot = new Map(keys.map((key, index) => [key, index]));
  const fromByKey = new Map(from.map((p) => [p.key, p]));
  const toByKey = new Map(to.map((p) => [p.key, p]));

  const knownFrom = from.map(
    (p) => [slot.get(p.key) ?? 0, p.x] as [number, number]
  );
  const knownTo = to.map(
    (p) => [slot.get(p.key) ?? 0, p.x] as [number, number]
  );
  const toSpacing = slotSpacing(knownTo) ?? 0;
  const fromSpacing = slotSpacing(knownFrom) ?? toSpacing;
  const xFrom = placeSlots(keys.length, knownFrom, fromSpacing);
  const xTo = placeSlots(keys.length, knownTo, toSpacing || fromSpacing);

  return keys.map((key, index) => {
    const a = fromByKey.get(key);
    const b = toByKey.get(key);
    const hasBaseline = options.baseline !== undefined;
    let y0: number | null;
    let y1: number | null;
    if (a && b) {
      y0 = a.y ?? b.y;
      y1 = b.y;
    } else if (b) {
      y0 = hasBaseline ? (options.baseline as number) : b.y;
      y1 = b.y;
    } else {
      y0 = a?.y ?? null;
      y1 = hasBaseline ? (options.baseline as number) : y0;
    }
    return {
      key,
      x0: xFrom[index],
      x1: xTo[index],
      y0,
      y1,
      inTarget: Boolean(b),
    };
  });
}

/** The points at progress `t` (0 to 1) of a morph. */
export function interpolatePoints(
  points: MorphPoint[],
  t: number
): PlotPoint[] {
  return points.map((p) => {
    const y = p.y0 === null || p.y1 === null ? p.y1 : p.y0 + (p.y1 - p.y0) * t;
    return { key: p.key, x: p.x0 + (p.x1 - p.x0) * t, y };
  });
}

/** True when two layouts would draw the same thing. */
export function samePoints(a: PlotPoint[], b: PlotPoint[]) {
  if (a.length !== b.length) {
    return false;
  }
  return a.every(
    (p, i) =>
      p.key === b[i].key &&
      Math.abs(p.x - b[i].x) < 0.01 &&
      (p.y === null
        ? b[i].y === null
        : b[i].y !== null && Math.abs(p.y - (b[i].y as number)) < 0.01)
  );
}
