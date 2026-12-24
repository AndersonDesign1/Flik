import { ease } from "@/components/landing/scroll";

/** A point in percent of the stage, with a lean and a size. */
export interface Pose {
  size: number;
  turn: number;
  x: number;
  y: number;
}

/**
 * Something thrown from one pose to another: a curve that rises `arc` percent
 * above the straight line, between two points of the scroll.
 */
export function fly(
  at: number,
  [from, to]: [number, number],
  [start, end]: [Pose, Pose],
  arc: number
): Pose {
  const u = ease(at, from, to);
  const mix = (a: number, b: number) => a + (b - a) * u;
  return {
    size: mix(start.size, end.size),
    turn: mix(start.turn, end.turn),
    x: mix(start.x, end.x),
    y: mix(start.y, end.y) - Math.sin(u * Math.PI) * arc,
  };
}

/** Puts an element there. It must fill the stage, with its picture centred. */
export function pose(element: HTMLElement | null, { size, turn, x, y }: Pose) {
  if (element) {
    element.style.transform = `translate3d(${x.toFixed(2)}%, ${y.toFixed(2)}%, 0) rotate(${turn.toFixed(2)}deg) scale(${size.toFixed(3)})`;
  }
}
