/** Less than this much of a screen is a nudge, and stays where it was left. */
const NUDGE = 0.16;
/** After this much travel, a near miss is lined up too. */
const TRIP = 0.5;

/**
 * Where to come to rest when the scroll stops with an edge between two screens
 * in view: on with the move, in the direction the reader was going. Returns
 * null where it already rests well, or was only nudged.
 */
export function settleAt({
  edges,
  forward,
  travel,
  view,
  y,
}: {
  /** The top of every screen, from the top of the page, in order. */
  edges: number[];
  /** Whether the reader was going down the page. */
  forward: boolean;
  /** How far the move went. */
  travel: number;
  /** The window's height. */
  view: number;
  y: number;
}) {
  const next = edges.findIndex((edge) => edge > y + 1);
  const below = edges[next];
  const top = edges[next - 1] ?? 0;
  if (below === undefined || below >= y + view - 1 || Math.abs(top - y) <= 1) {
    return null;
  }
  // A tall section is left by its foot. One that's shorter than the window, as
  // when a phone's address bar slides away, is left by its top.
  const above = Math.max(top, below - view);
  const done = (forward ? y - above : below - y) / view;
  if (done >= NUDGE) {
    return forward ? below : above;
  }
  if (travel < view * TRIP) {
    return null;
  }
  return forward ? above : below;
}
