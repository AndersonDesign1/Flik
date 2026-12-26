/**
 * What Flik charges, in one place. Checkout, the dashboard and the marketing
 * pages all read it from here, so the site can't promise one fee and charge
 * another. Pure, and unit-tested in fees.test.ts.
 *
 * There are no plans: every store has every feature, and Flik earns only when
 * something sells. The fee covers card processing, so it can't drop below what
 * Bachs takes from Flik on a foreign card (6.5% + $0.43 of each sale).
 */

/** Added to the percentage on every paid order, in cents. */
export const FEE_FIXED_MINOR = 50;

/**
 * Flik's share, by what the store sold in the 30 days before the order. The
 * more a store sells, the less Flik takes. `from` is in cents.
 */
export const FEE_LEVELS = [
  { from: 0, percent: 10 },
  { from: 100_000, percent: 9 },
  { from: 500_000, percent: 8 },
] as const;

export type FeeLevel = (typeof FEE_LEVELS)[number];

/** How far back sales count towards a level. */
export const FEE_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

/** Past this, more sales change nothing, so there's no need to add them up. */
export const TOP_LEVEL_FROM = Math.max(...FEE_LEVELS.map(({ from }) => from));

/** The level a store is on after selling `soldMinor` in the last 30 days. */
export function feeLevelFor(soldMinor: number): FeeLevel {
  let reached: FeeLevel = FEE_LEVELS[0];
  for (const level of FEE_LEVELS) {
    if (soldMinor >= level.from) {
      reached = level;
    }
  }
  return reached;
}

/**
 * Flik's fee on one paid order, in cents. Bachs refuses a fee of zero or one
 * that isn't less than the sale, so the smallest sales are bounded.
 */
export function feeOnSale(amountMinor: number, percent: number) {
  if (amountMinor <= 1) {
    throw new Error("A paid order must be more than 0.01");
  }
  const fee = Math.round((amountMinor * percent) / 100) + FEE_FIXED_MINOR;
  return Math.min(fee, amountMinor - 1);
}
