/**
 * The flicked card, as plain sums of how far the scroll has come. Positions
 * are in card widths, measured from where the deck sits, so a resize never
 * leaves a card behind, and scrolling back up plays it backwards.
 */

import { ease } from "@/components/landing/scroll";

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
  [-3, -0.03, 0.01],
  [-11, -0.06, 0.02],
  [-19, -0.08, 0.03],
  [-27, -0.1, 0.04],
] as const;

const mix = (from: number, to: number, u: number) => from + (to - from) * u;

/** Where a card rests, by its place in the deck. Between places, in between. */
export function restAt(place: number): Pose {
  const last = FAN.length - 1;
  const at = Math.min(last, Math.max(0, place));
  const low = FAN[Math.floor(at)];
  const high = FAN[Math.ceil(at)];
  const [deg, dx, dy] = low.map((value, i) => mix(value, high[i], at % 1));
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

/** The parts of one step, one after the other. */
const PULL = 0.16;
const LAND = 0.6;
const GONE = 0.78;
const PRINT = { from: 0.68, to: 0.97 };

/** Where the printer's slot is, as the deck sees it. */
export interface Slot {
  /** The card's size as it goes in, so it fits. */
  scale: number;
  x: number;
  y: number;
}

export interface Flight extends Pose {
  scale: number;
  /** Share of the card already inside the printer, from its top edge. */
  taken: number;
}

/** A curve that leaves at one speed and arrives at another. */
function glide(from: number, v0: number, to: number, v1: number, u: number) {
  const u2 = u * u;
  const u3 = u2 * u;
  return (
    (2 * u3 - 3 * u2 + 1) * from +
    (u3 - 2 * u2 + u) * v0 +
    (3 * u2 - 2 * u3) * to +
    (u3 - u2) * v1
  );
}

/** The top card, from the deck into the slot, as `u` goes from 0 to 1. */
export function flightAt(u: number, slot: Slot): Flight {
  const home = restAt(0);
  // A small pull back, like a thumb getting ready.
  const back = { r: home.r - 9, x: home.x - 0.13, y: home.y + 0.05 };
  if (u <= PULL) {
    const t = ease(u, 0, PULL);
    return {
      r: mix(home.r, back.r, t),
      scale: 1,
      taken: 0,
      x: mix(home.x, back.x, t),
      y: mix(home.y, back.y, t),
    };
  }
  const height = TALL * slot.scale;
  // Straight up against the slot, so it can slide in.
  const y = slot.y - (TALL - height) / 2;
  const pull = (height * (LAND - PULL)) / (GONE - LAND);
  if (u < LAND) {
    const t = (u - PULL) / (LAND - PULL);
    const far = slot.x - back.x;
    return {
      r: glide(back.r, 70, 0, 0, t),
      scale: glide(1, 0.2, slot.scale, 0, t),
      taken: 0,
      x: glide(back.x, far * 1.5, slot.x, 0, t),
      // It arrives moving up, at the speed the slot then pulls.
      y: glide(back.y, 0.3, y, -pull * 0.9, t),
    };
  }
  const taken = Math.min(1, (u - LAND) / (GONE - LAND));
  return {
    r: 0,
    scale: slot.scale,
    taken,
    x: slot.x,
    y: y - taken * height,
  };
}

/** How much of the sale is on paper. */
export const printedAt = (u: number) => ease(u, PRINT.from, PRINT.to);

/** How far the deck has closed up behind the card that left. */
export const closedAt = (u: number) => ease(u, PULL, LAND);

/** The printer lifts as it bites: 0, up to 1, and back to 0. */
export const biteAt = (u: number) =>
  Math.sin(Math.PI * Math.min(1, Math.max(0, (u - LAND) / (GONE - LAND))));
