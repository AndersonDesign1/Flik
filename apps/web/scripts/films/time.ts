/** Curves for the films. Time is in seconds, and a film is a loop. */

const hold = (u: number) => Math.min(1, Math.max(0, u));

/** 0 before `from`, 1 after `to`. */
export const part = (time: number, from: number, to: number) =>
  hold((time - from) / (to - from));

/** Slow, quick, slow. */
export const glide = (u: number) => u * u * u * (u * (6 * u - 15) + 10);
/** Quick, then settles. */
export const land = (u: number) => 1 - (1 - u) ** 4;
/** Falls. */
export const drop = (u: number) => u * u;
/** A little past the end and back. */
export const over = (u: number, much = 1.4) =>
  1 + (much + 1) * (u - 1) ** 3 + much * (u - 1) ** 2;

export const mix = (a: number, b: number, u: number) => a + (b - a) * u;

/** What is left of a knock at `from`: a swing that dies out. */
export function swing(
  time: number,
  from: number,
  size: number,
  turns = 1.6,
  fade = 2.4
) {
  const t = time - from;
  return t <= 0
    ? 0
    : size * Math.exp(-fade * t) * Math.sin(t * turns * Math.PI * 2);
}

/**
 * A smooth line through points in time, that never goes past them and holds
 * still between equal ones. It ends where it starts.
 */
export function path(length: number, points: [time: number, value: number][]) {
  const last = points.length - 1;
  const span = (i: number) =>
    i === last
      ? points[0][0] + length - points[last][0]
      : points[i + 1][0] - points[i][0];
  const next = (i: number) => (i === last ? 0 : i + 1);
  const before = (i: number) => (i === 0 ? last : i - 1);
  const slope = (i: number) => (points[next(i)][1] - points[i][1]) / span(i);
  const tangent = points.map((_, i) => {
    const a = slope(before(i));
    const b = slope(i);
    if (a * b <= 0) {
      return 0;
    }
    const wa = 2 * span(i) + span(before(i));
    const wb = span(i) + 2 * span(before(i));
    return (wa + wb) / (wa / a + wb / b);
  });
  return (time: number) => {
    const at = time < points[0][0] ? time + length : time;
    const i = points.findLastIndex(([start]) => start <= at);
    const width = span(i);
    const [from, a] = points[i];
    const [, b] = points[next(i)];
    const u = (at - from) / width;
    return (
      a * (1 + 2 * u) * (1 - u) ** 2 +
      tangent[i] * width * u * (1 - u) ** 2 +
      b * u * u * (3 - 2 * u) -
      tangent[next(i)] * width * u * u * (1 - u)
    );
  };
}
