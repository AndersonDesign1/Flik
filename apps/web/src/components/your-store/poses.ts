import type { Pose } from "@/components/landing/flight";

const at = (x: number, y: number, size: number, turn = 0): Pose => ({
  size,
  turn,
  x,
  y,
});

/**
 * Where the five products stand in each layout, in percent of the stage from
 * its middle: the film, the kit, the cassette, the type block and the book.
 */
export const ARRANGED: { small: Pose[]; wide: Pose[] }[] = [
  {
    small: [
      at(-31, 2, 0.95),
      at(0, 2, 0.95),
      at(31, 2, 0.95),
      at(-18, 29, 1.05),
      at(18, 29, 1.05),
    ],
    wide: [
      at(-37, 16.5, 1.16),
      at(-18.5, 16.5, 1.16),
      at(0, 16.5, 1.16),
      at(18.5, 16.5, 1.16),
      at(37, 16.5, 1.16),
    ],
  },
  {
    small: [
      at(4, -1, 2),
      at(-37, 23, 0.4),
      at(-37, 30, 0.4),
      at(-37, 37, 0.4),
      at(-37, 44, 0.4),
    ],
    wide: [
      at(-15, 13, 1.75),
      at(12, -4, 0.38),
      at(12, 8, 0.38),
      at(12, 20, 0.38),
      at(12, 32, 0.38),
    ],
  },
  {
    small: [
      at(-20, -3, 1.3, -10),
      at(24, 2, 1, 9),
      at(-24, 21, 1.05, 7),
      at(26, 24, 1.15, -8),
      at(0, 38, 1.1, 6),
    ],
    wide: [
      at(-31, 12, 1.35, -10),
      at(-10, 2, 0.95, 8),
      at(10, 25, 1.2, -7),
      at(-13, 32, 0.95, 5),
      at(31, 8, 1.4, 11),
    ],
  },
  {
    small: [
      at(-37, -7, 0.5),
      at(-37, 5, 0.5),
      at(-37, 17, 0.5),
      at(-37, 29, 0.5),
      at(-37, 41, 0.5),
    ],
    wide: [
      at(-40, -12, 0.42),
      at(-40, 1.5, 0.42),
      at(-40, 15, 0.42),
      at(-40, 28.5, 0.42),
      at(-40, 42, 0.42),
    ],
  },
];
