/**
 * The maths behind the flicked card. Positions are in card widths, measured
 * from where the deck sits, so a resize never leaves a card behind.
 */

/** Card height over card width. */
export const TALL = 1.32;

export interface Pose {
  r: number;
  x: number;
  y: number;
}

/** Fanned from the bottom left corner, front card first: degrees, nudge. */
const FAN = [
  [5, 0, 0],
  [0, -0.025, 0.013],
  [-5, -0.05, 0.025],
  [-10, -0.07, 0.038],
] as const;

/** Where a card rests, by its place in the deck. */
export function restAt(place: number): Pose {
  const [deg, dx, dy] = FAN[Math.min(place, FAN.length - 1)];
  const angle = (deg * Math.PI) / 180;
  const lean = 1 - Math.cos(angle);
  return {
    r: deg,
    x: dx - lean * 0.5 + Math.sin(angle) * (TALL / 2),
    y: dy + Math.sin(angle) * 0.5 + lean * (TALL / 2),
  };
}

export const toTransform = ({ r, x, y }: Pose, scale = 1) =>
  `translate(${(x * 100).toFixed(3)}%, ${((y / TALL) * 100).toFixed(3)}%) rotate(${r.toFixed(3)}deg) scale(${scale.toFixed(4)})`;

/**
 * A curve that starts at `from` with speed `v0` and arrives at `to` with speed
 * `v1`, both in units per whole trip. `u` runs from 0 to 1.
 */
export function glide(
  from: number,
  v0: number,
  to: number,
  v1: number,
  u: number
) {
  const u2 = u * u;
  const u3 = u2 * u;
  return (
    (2 * u3 - 3 * u2 + 1) * from +
    (u3 - 2 * u2 + u) * v0 +
    (3 * u2 - 2 * u3) * to +
    (u3 - u2) * v1
  );
}

/** The further you pull, the less it follows, and never past `limit`. */
export const rubber = (distance: number, limit: number) =>
  limit * (1 - 1 / ((distance * 0.6) / limit + 1));

export type Verdict = "home" | "next" | "sell";

/** Where the card is headed counts, not only where it was let go. */
export function decide(dx: number, vx: number): Verdict {
  const headed = dx + vx * 0.15;
  if (headed > 0.4) {
    return "sell";
  }
  return headed < -0.45 && dx < 0 ? "next" : "home";
}

export interface Sample {
  t: number;
  x: number;
  y: number;
}

/** Pixels per second over the last tenth of a second before `now` (ms). */
export function speedOf(samples: Sample[], now: number) {
  const recent = samples.filter(({ t }) => now - t <= 100);
  const [first] = recent;
  const last = recent.at(-1);
  if (!(first && last) || now - first.t < 8) {
    return { x: 0, y: 0 };
  }
  const seconds = (now - first.t) / 1000;
  return { x: (last.x - first.x) / seconds, y: (last.y - first.y) / seconds };
}
