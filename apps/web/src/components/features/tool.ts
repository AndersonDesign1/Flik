/**
 * The pocket tool, in its own units: the handle is 4.4 long. Everything here
 * comes from scripts/assets/pocket.py, which prints it with each picture.
 */
export const BODY = {
  /** Where the two pins are, as shares of the picture. */
  left: { x: 0.126, y: 0.5 },
  right: { x: 0.763, y: 0.5 },
  units: 5.025,
};

export type Arm = "brush" | "key" | "lens" | "opener" | "pen";

/** `pin` turns in the handle, `tip` is the end that does the work. */
export const ARMS: Record<
  Arm,
  {
    pin: { x: number; y: number };
    tip: { x: number; y: number };
    units: number;
  }
> = {
  brush: { pin: { x: 0.093, y: 0.5 }, tip: { x: 0.94, y: 0.5 }, units: 3.742 },
  key: {
    pin: { x: 0.094, y: 0.461 },
    tip: { x: 0.994, y: 0.337 },
    units: 3.733,
  },
  lens: { pin: { x: 0.093, y: 0.5 }, tip: { x: 0.84, y: 0.5 }, units: 3.721 },
  opener: { pin: { x: 0.095, y: 0.5 }, tip: { x: 0.73, y: 0.5 }, units: 3.712 },
  pen: { pin: { x: 0.093, y: 0.5 }, tip: { x: 0.994, y: 0.5 }, units: 3.729 },
};

/** Which pin each arm turns on, and how far round it folds out, in degrees. */
export const FAN: { arm: Arm; open: number; pin: "left" | "right" }[] = [
  { arm: "pen", open: -158, pin: "left" },
  { arm: "opener", open: -122, pin: "left" },
  { arm: "brush", open: -86, pin: "left" },
  { arm: "key", open: -62 + 360, pin: "right" },
  { arm: "lens", open: -24 + 360, pin: "right" },
];

/** Where an arm lies when it's folded away: along the handle. */
export const folded = (pin: "left" | "right") => (pin === "left" ? 0 : 180);
