/**
 * What Flik charges, in one place. Checkout, the dashboard and the marketing
 * pages all read it from here, so the site can't promise one fee and charge
 * another. Pure, and unit-tested in fees.test.ts.
 *
 * There are no plans: every store has every feature, and Flik earns only when
 * something sells. The fee covers card processing, so it can't drop below what
 * Bachs takes from Flik: 6.5% + $0.43 of a sale on a foreign card, and 2%
 * (never more than ₦2,000) on a Nigerian one.
 */

/** The currencies a product can be priced and sold in. */
export const CURRENCIES = ["USD", "NGN"] as const;

export type Currency = (typeof CURRENCIES)[number];

export function isCurrency(value: unknown): value is Currency {
  return CURRENCIES.some((currency) => currency === value);
}

/** Added to the percentage on every paid dollar order, in cents. */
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

/** A dollar level, with its exact numbers: the pricing page has art for each. */
export type FeeLevel = (typeof FEE_LEVELS)[number];

interface Level {
  /** What the store has to have sold, in minor units. */
  readonly from: number;
  readonly percent: number;
}

interface FeeRules {
  /** Smaller orders pay the percentage only. */
  readonly fixedFromMinor: number;
  /** Added to the percentage, in minor units. */
  readonly fixedMinor: number;
  readonly levels: readonly [Level, ...Level[]];
}

/** The fee in each currency. Amounts are in its minor units (cents, kobo). */
export const FEES: Record<Currency, FeeRules> = {
  NGN: {
    fixedFromMinor: 250_000,
    fixedMinor: 10_000,
    levels: [
      { from: 0, percent: 5 },
      { from: 100_000_000, percent: 4 },
      { from: 500_000_000, percent: 3.5 },
    ],
  },
  USD: {
    fixedFromMinor: 0,
    fixedMinor: FEE_FIXED_MINOR,
    levels: FEE_LEVELS,
  },
};

/** How far back sales count towards a level. */
export const FEE_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

/** Past this, more sales change nothing, so there's no need to add them up. */
export function topLevelFrom(currency: Currency) {
  return Math.max(...FEES[currency].levels.map(({ from }) => from));
}

/**
 * The level a store is on after selling `soldMinor` in the last 30 days.
 * Only sales in the same currency count.
 */
export function feeLevelFor(soldMinor: number): FeeLevel;
export function feeLevelFor(soldMinor: number, currency: Currency): Level;
export function feeLevelFor(
  soldMinor: number,
  currency: Currency = "USD"
): Level {
  const { levels } = FEES[currency];
  let [reached] = levels;
  for (const level of levels) {
    if (soldMinor >= level.from) {
      reached = level;
    }
  }
  return reached;
}

/**
 * Flik's fee on one paid order, in minor units. Bachs refuses a fee of zero or
 * one that isn't less than the sale, so the smallest sales are bounded.
 */
export function feeOnSale(
  amountMinor: number,
  percent: number,
  currency: Currency = "USD"
) {
  if (amountMinor <= 1) {
    throw new Error("A paid order must be more than 0.01");
  }
  const { fixedFromMinor, fixedMinor } = FEES[currency];
  const fee =
    Math.round((amountMinor * percent) / 100) +
    (amountMinor >= fixedFromMinor ? fixedMinor : 0);
  return Math.min(fee, amountMinor - 1);
}

/**
 * The smallest and largest single payment Bachs takes, by card in dollars and
 * by any method in naira. These are a new account's limits; raise them here if
 * Bachs raises Flik's.
 */
export const PAYMENT_RANGE: Record<Currency, { max: number; min: number }> = {
  NGN: { max: 7_000_000, min: 100 },
  USD: { max: 1000, min: 1 },
};

/** Written so that NaN is out of range as well. */
export const canBePaid = (amount: number, currency: Currency) =>
  amount >= PAYMENT_RANGE[currency].min &&
  amount <= PAYMENT_RANGE[currency].max;

/** What's wrong with a product's dollar price, or null when it can be saved. */
export function priceProblem(price: number) {
  return price === 0 || canBePaid(price, "USD")
    ? null
    : "The price needs to be between $1 and $1,000, or 0 to give it away for free.";
}

/** What's wrong with a product's naira price, or null when it can be saved. */
export function priceNgnProblem(price: number, priceNgn: number | undefined) {
  if (priceNgn === undefined) {
    return null;
  }
  if (price === 0) {
    return "A free product has no naira price. It’s free in naira too.";
  }
  if (!canBePaid(priceNgn, "NGN")) {
    return "The naira price needs to be between ₦100 and ₦7,000,000.";
  }
  return null;
}
