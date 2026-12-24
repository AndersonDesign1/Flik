import { ease } from "@/components/landing/scroll";

/** Where each machine stands along the belt, in units. */
export const PLACES = { crate: 21.4, gantry: 9.4, phone: 15.4, press: 3.1 };

/** Where the product rests at each stop: the start, out of the press, … */
const STOPS = [0, 5.7, PLACES.gantry, PLACES.phone, PLACES.crate];

/** The number of moves from the file to the sale. */
export const BELT_STEPS = STOPS.length - 1;

/** How far into a move the belt has stopped. */
const STOPPED = 0.7;

/** Up and back down again between two points of the scroll. */
const bump = (at: number, from: number, to: number) => {
  const u = Math.min(1, Math.max(0, (at - from) / (to - from)));
  return Math.sin(u * Math.PI);
};

export interface Belt {
  /** How high the product is off the belt, in units. */
  lift: number;
  /** Whether it has been through the press. */
  made: boolean;
  /** Whether the stamp has been down on it. */
  priced: boolean;
  /** 0 to 1: how far down the stamp is. */
  stamp: number;
  /** Degrees the product leans. */
  tilt: number;
  /** How far along the belt the product is, in units. */
  x: number;
}

/** Everything on the belt at any point of the scroll, from 0 to BELT_STEPS. */
export function beltAt(at: number): Belt {
  const step = Math.min(BELT_STEPS - 1, Math.max(0, Math.floor(at)));
  const u = Math.min(1, Math.max(0, at - step));
  // It stops under the machine before the machine does anything. Only the last
  // stretch goes all the way, over the side of the crate.
  const along = ease(u, 0, step === BELT_STEPS - 1 ? 1 : STOPPED);
  const x = STOPS[step] + (STOPS[step + 1] - STOPS[step]) * along;
  // Up onto the phone's page, and later over the side of the crate.
  const shown = ease(at, 2.72, 3) * (1 - ease(at, 3, 3.3)) * 1.05;
  const hop = bump(at, 3.42, 4) * 1.9;
  return {
    lift: shown + hop,
    made: x >= PLACES.press,
    priced: at >= 1.86,
    stamp: bump(at, 1.72, 2),
    tilt: bump(at, 3.42, 4) * 9,
    x,
  };
}
