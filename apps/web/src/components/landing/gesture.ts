/**
 * Tells one push of a wheel or trackpad from the next. A trackpad goes on
 * sending smaller and smaller deltas long after the fingers have left it, and
 * those belong to the push that caused them.
 */
export interface Push {
  /** When its latest event came, in ms. */
  last: number;
  /** A slow average of the size of its deltas. */
  level: number;
  /** The largest delta so far. */
  peak: number;
  way: -1 | 1;
}

/** Longer than this without an event, and the push is over. */
export const QUIET = 130;
/** Pushing on against a stop for this long goes past it. */
const LEAN = 550;
/** Deltas smaller than this are the last of a flick, never a new push. */
const FAINT = 10;

/** What the page is doing as an event comes in. */
export interface Page {
  /** Still well on its way to a stop. */
  busy: boolean;
  /** How long it has been at rest on one, in ms. */
  held: number;
}

/**
 * Takes in one event. Gives back the push it belongs to, the same object if
 * it's part of the last one. While the page is busy only turning round counts,
 * so moves never pile up.
 */
export function pushed(
  push: Push | undefined,
  delta: number,
  now: number,
  { busy, held }: Page
): Push {
  const size = Math.abs(delta);
  const way = delta < 0 ? -1 : 1;
  const fresh: Push = { last: now, level: size, peak: size, way };
  if (!push || push.way !== way) {
    return fresh;
  }
  const paused = now - push.last > QUIET;
  // It had died down, and there's force behind it again.
  const again =
    push.level < push.peak * 0.5 && size > push.level * 2 && size > FAINT * 2;
  // Not dying down at all: a slow, steady scroll, or a wheel kept turning.
  const steady = held > LEAN && size >= FAINT && size >= push.level * 0.95;
  if (!busy && (paused || again || steady)) {
    return fresh;
  }
  push.last = now;
  push.level += (size - push.level) * 0.15;
  push.peak = Math.max(push.peak, size);
  return push;
}

/** The nearest stop past `y`, the way the push is going. */
export function stopPast(stops: number[], y: number, way: -1 | 1) {
  return way > 0
    ? stops.find((stop) => stop > y + 2)
    : stops.findLast((stop) => stop < y - 2);
}
