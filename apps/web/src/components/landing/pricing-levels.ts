import { feeOn, keepOf } from "@/components/landing/goods";
import type { FeeLevel } from "../../../convex/lib/fees";
import { FEE_LEVELS, feeLevelFor } from "../../../convex/lib/fees";

export const LEVEL_IDS = ["first", "growing", "busy"] as const;
export type LevelId = (typeof LEVEL_IDS)[number];

export interface Level extends Pick<FeeLevel, "from" | "percent"> {
  id: LevelId;
  name: string;
  /** A month that lands on this level, to show on the receipt. */
  sample: { count: number; dollars: number };
}

const [first, growing, busy] = FEE_LEVELS;

/** Flik's fee as a store grows. The numbers are the ones checkout charges. */
export const LEVELS: readonly Level[] = [
  {
    ...first,
    id: "first",
    name: "First sales",
    sample: { count: 20, dollars: 29 },
  },
  {
    ...growing,
    id: "growing",
    name: "Growing",
    sample: { count: 60, dollars: 29 },
  },
  {
    ...busy,
    id: "busy",
    name: "Busy",
    sample: { count: 200, dollars: 29 },
  },
];

/** The level for this much sold in 30 days, in cents. */
export function levelFor(sales: number): Level {
  const { percent } = feeLevelFor(sales);
  return LEVELS.find((level) => level.percent === percent) ?? LEVELS[0];
}

/** The level after this one, or nothing at the top. */
export const levelAfter = (level: Level): Level | undefined =>
  LEVELS[LEVELS.indexOf(level) + 1];

export interface Month {
  fee: number;
  keep: number;
  level: Level;
  sales: number;
}

/**
 * One month of many alike, in cents, so every sale is on the level a full 30
 * days earn. A store's first month costs more: it starts at the first level.
 */
export function monthOf(price: number, count: number): Month {
  const sales = price * count;
  const level = levelFor(sales);
  return {
    fee: feeOn(price, level.percent) * count,
    keep: keepOf(price, level.percent) * count,
    level,
    sales,
  };
}
