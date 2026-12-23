import type { GoodId } from "@/components/landing/goods";
import { ease } from "@/components/landing/scroll";

/** Each product's resting turn in degrees, so its label can be read. */
export const REST: Record<GoodId, number> = {
  book: 26,
  box: -24,
  can: -16,
  cass: 20,
  font: -20,
};

/** The part of a step where things move. The rest of it is for looking. */
const MOVES = { from: 0.14, to: 0.9 };

export interface Showing {
  /** Degrees from the resting pose. */
  angle: number;
  id: GoodId;
  /** 0 to 1: how far the next kind has taken over the wall and the words. */
  turned: number;
}

/**
 * What the shelf shows at any point of the scroll. A product turns until it is
 * edge-on, where the next one takes its place and turns to face you.
 */
export function showAt(ids: readonly GoodId[], at: number): Showing {
  const step = Math.min(ids.length - 1, Math.max(0, Math.floor(at)));
  const now = ids[step];
  const next = ids[step + 1];
  const turned = next ? ease(at - step, MOVES.from, MOVES.to) : 0;
  if (!(next && turned)) {
    return { angle: 0, id: now, turned: 0 };
  }
  const leave = 90 + REST[now];
  const arrive = 90 - REST[next];
  const degrees = turned * (leave + arrive);
  return degrees < leave
    ? { angle: -degrees, id: now, turned }
    : { angle: leave + arrive - degrees, id: next, turned };
}
