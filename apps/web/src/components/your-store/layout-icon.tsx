import type { StoreLayoutName } from "@/lib/store-theme/theme";

/** Boxes as [x, y, width, height, corner], and circles as [x, y, radius]. */
const DRAWN: Record<StoreLayoutName, number[][]> = {
  shelf: [
    [6, 6, 8, 9, 1],
    [20, 6, 8, 9, 1],
    [34, 6, 8, 9, 1],
    [2, 15, 44, 3, 0],
    [12, 21, 8, 9, 1],
    [28, 21, 8, 9, 1],
    [2, 30, 44, 3, 0],
  ],
  magazine: [
    [2, 2, 44, 6, 1],
    [2, 11, 25, 23, 2],
    [31, 12, 15, 3, 1],
    [31, 18, 15, 3, 1],
    [31, 24, 15, 3, 1],
    [31, 30, 15, 3, 1],
  ],
  tabletop: [
    [9, 9, 7],
    [27, 7, 5],
    [40, 13, 6],
    [23, 20, 6],
    [9, 28, 5],
    [36, 28, 7],
  ],
  index: [
    [2, 3, 30, 5, 1],
    [2, 12, 30, 5, 1],
    [2, 21, 30, 5, 1],
    [2, 30, 30, 4, 1],
    [36, 3, 10, 14, 1],
  ],
};

/** A layout drawn small, to pick it by its shape. */
export function LayoutIcon({ layout }: { layout: StoreLayoutName }) {
  return (
    <svg
      aria-hidden="true"
      className="h-9 w-12 [&&]:size-auto"
      fill="currentColor"
      height="36"
      viewBox="0 0 48 36"
      width="48"
    >
      {DRAWN[layout].map(([x, y, w, h, r]) =>
        h === undefined ? (
          <circle cx={x} cy={y} key={`${x}-${y}`} r={w} />
        ) : (
          <rect height={h} key={`${x}-${y}`} rx={r} width={w} x={x} y={y} />
        )
      )}
    </svg>
  );
}
