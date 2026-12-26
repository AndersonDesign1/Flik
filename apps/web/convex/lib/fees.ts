/**
 * What Flik charges, in one place. Checkout, the dashboard and the marketing
 * pages all read it from here, so the site can't promise one fee and charge
 * another. Pure, and unit-tested in fees.test.ts.
 *
 * There are no plans: every store has every feature, and Flik earns only when
 * something sells. The fee covers payment processing, so it can't drop below
 * what Bachs takes from Flik: 6.5% + 0.43 of a sale on a foreign card, 4.5% on
 * mobile money, and 2% (never more than ₦2,000) on a Nigerian card.
 */

/**
 * How a currency is paid decides its fee. "card" is any card from outside
 * Nigeria, and "naira" is a Nigerian card, bank transfer or OPay.
 */
export type PayKind = "card" | "mobile" | "naira";

interface CurrencyRules {
  readonly kind: PayKind;
  /** The largest single payment, in whole units. */
  readonly max: number;
  /** The smallest single payment, in whole units. */
  readonly min: number;
  /** As it reads in a sentence: "a price in Kenyan shillings". */
  readonly name: string;
  /**
   * Roughly how many make one dollar (December 2026). Only for adding up sales
   * towards a fee level and for suggesting prices, never for charging.
   */
  readonly perDollar: number;
  /** Paid in whole units only: a phone wallet has no cents in it. */
  readonly whole?: true;
}

/**
 * Every currency a product can be priced and sold in, in the order they're
 * listed. The limits are a new Bachs account's: $1 to $1,000 by card and up to
 * $5,000 by mobile money, with room left for the exchange rate to move. Raise
 * them here if Bachs raises Flik's.
 */
export const CURRENCY_RULES = {
  USD: { kind: "card", max: 1000, min: 1, name: "US dollars", perDollar: 1 },
  NGN: {
    kind: "naira",
    max: 7_000_000,
    min: 100,
    name: "naira",
    perDollar: 1400,
  },
  GHS: {
    kind: "mobile",
    max: 45_000,
    min: 10,
    name: "Ghanaian cedis",
    perDollar: 12,
  },
  KES: {
    kind: "mobile",
    max: 500_000,
    min: 100,
    name: "Kenyan shillings",
    perDollar: 130,
    whole: true,
  },
  UGX: {
    kind: "mobile",
    max: 15_000_000,
    min: 3000,
    name: "Ugandan shillings",
    perDollar: 4300,
    whole: true,
  },
  TZS: {
    kind: "mobile",
    max: 10_000_000,
    min: 2000,
    name: "Tanzanian shillings",
    perDollar: 2800,
    whole: true,
  },
  RWF: {
    kind: "mobile",
    max: 5_000_000,
    min: 1000,
    name: "Rwandan francs",
    perDollar: 1480,
    whole: true,
  },
  ZMW: {
    kind: "mobile",
    max: 85_000,
    min: 20,
    name: "Zambian kwacha",
    perDollar: 23,
  },
  MWK: {
    kind: "mobile",
    max: 6_000_000,
    min: 1500,
    name: "Malawian kwacha",
    perDollar: 1740,
    whole: true,
  },
  XOF: {
    kind: "mobile",
    max: 2_200_000,
    min: 500,
    name: "West African CFA francs",
    perDollar: 610,
    whole: true,
  },
  XAF: {
    kind: "mobile",
    max: 2_200_000,
    min: 500,
    name: "Central African CFA francs",
    perDollar: 610,
    whole: true,
  },
  GBP: {
    kind: "card",
    max: 700,
    min: 1,
    name: "British pounds",
    perDollar: 0.78,
  },
  EUR: { kind: "card", max: 850, min: 1, name: "euros", perDollar: 0.93 },
  CAD: {
    kind: "card",
    max: 1300,
    min: 2,
    name: "Canadian dollars",
    perDollar: 1.43,
  },
  AUD: {
    kind: "card",
    max: 1400,
    min: 2,
    name: "Australian dollars",
    perDollar: 1.53,
  },
} as const satisfies Record<string, CurrencyRules>;

export type Currency = keyof typeof CURRENCY_RULES;

/** Currencies a product can have its own price in, beside its dollar one. */
export type LocalCurrency = Exclude<Currency, "USD">;

export const CURRENCIES = Object.keys(CURRENCY_RULES) as Currency[];

export const LOCAL_CURRENCIES = CURRENCIES.filter(
  (currency): currency is LocalCurrency => currency !== "USD"
);

export const rulesFor = (currency: Currency): CurrencyRules =>
  CURRENCY_RULES[currency];

export function isCurrency(value: unknown): value is Currency {
  return CURRENCIES.some((currency) => currency === value);
}

/** An amount in a sentence: "$1,000", "₦100", "45,000 Ghanaian cedis". */
export function amountInWords(amount: number, currency: Currency) {
  const number = amount.toLocaleString("en-US");
  if (currency === "USD") {
    return `$${number}`;
  }
  return currency === "NGN"
    ? `₦${number}`
    : `${number} ${rulesFor(currency).name}`;
}

/** Added to the percentage on every paid card order, in cents (or pence). */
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

/** A card level, with its exact numbers: the pricing page has art for each. */
export type FeeLevel = (typeof FEE_LEVELS)[number];

interface Level {
  /** What the store has to have sold, in minor units. */
  readonly from: number;
  readonly percent: number;
}

interface FeeRules {
  /** Smaller orders pay the percentage only. */
  readonly fixedFromMinor: number;
  /** Added to the percentage, in minor units of the order's currency. */
  readonly fixedMinor: number;
  /** In kobo for naira, and in US cents for everything else. */
  readonly levels: readonly [Level, ...Level[]];
}

/** The fee for each way to pay. */
export const FEES: Record<PayKind, FeeRules> = {
  card: {
    fixedFromMinor: 0,
    fixedMinor: FEE_FIXED_MINOR,
    levels: FEE_LEVELS,
  },
  mobile: {
    fixedFromMinor: 0,
    fixedMinor: 0,
    levels: [
      { from: 0, percent: 7 },
      { from: 100_000, percent: 6.5 },
      { from: 500_000, percent: 6 },
    ],
  },
  naira: {
    fixedFromMinor: 250_000,
    fixedMinor: 10_000,
    levels: [
      { from: 0, percent: 5 },
      { from: 100_000_000, percent: 4 },
      { from: 500_000_000, percent: 3.5 },
    ],
  },
};

export const feesFor = (currency: Currency) => FEES[rulesFor(currency).kind];

/**
 * Sales are added up in naira or in dollars. Only naira stays naira: everything
 * else reaches the seller in dollars, so it all counts towards one total and a
 * store selling in five currencies isn't held back for it.
 */
export type Tally = "NGN" | "USD";

export const tallyOf = (currency: Currency): Tally =>
  currency === "NGN" ? "NGN" : "USD";

/** What an amount adds to its tally, in kobo or US cents. */
export const tallyMinor = (amountMinor: number, currency: Currency) =>
  currency === "NGN"
    ? amountMinor
    : Math.round(amountMinor / rulesFor(currency).perDollar);

/** How far back sales count towards a level. */
export const FEE_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

/** Past this, more sales change nothing, so there's no need to add them up. */
export function topLevelFrom(currency: Currency) {
  return Math.max(...feesFor(currency).levels.map(({ from }) => from));
}

/** The level a store is on once its tally for the last 30 days is `soldMinor`. */
export function feeLevelFor(soldMinor: number): FeeLevel;
export function feeLevelFor(soldMinor: number, currency: Currency): Level;
export function feeLevelFor(
  soldMinor: number,
  currency: Currency = "USD"
): Level {
  const { levels } = feesFor(currency);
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
 * one that isn't less than the sale, so the smallest sales are bounded. In a
 * currency without cents the fee is a whole amount too.
 */
export function feeOnSale(
  amountMinor: number,
  percent: number,
  currency: Currency = "USD"
) {
  const step = rulesFor(currency).whole ? 100 : 1;
  if (amountMinor <= step) {
    throw new Error("The order is too small to take a fee from");
  }
  const { fixedFromMinor, fixedMinor } = feesFor(currency);
  const fee =
    Math.round((amountMinor * percent) / 100 / step) * step +
    (amountMinor >= fixedFromMinor ? fixedMinor : 0);
  return Math.max(step, Math.min(fee, amountMinor - step));
}

/** Written so that NaN is out of range as well. */
export function canBePaid(amount: number, currency: Currency) {
  const { max, min } = rulesFor(currency);
  return amount >= min && amount <= max;
}

/** What's wrong with a product's dollar price, or null when it can be saved. */
export function priceProblem(price: number) {
  return price === 0 || canBePaid(price, "USD")
    ? null
    : "The price needs to be between $1 and $1,000, or 0 to give it away for free.";
}

/** What's wrong with a price in another currency, or null when it's fine. */
export function localPriceProblem(
  price: number,
  localPrice: number,
  currency: LocalCurrency
) {
  const { max, min, name, whole } = rulesFor(currency);
  if (price === 0) {
    return `A free product has no price in ${name}. It’s free everywhere.`;
  }
  if (!canBePaid(localPrice, currency)) {
    return `The price in ${name} needs to be between ${min.toLocaleString("en-US")} and ${max.toLocaleString("en-US")}.`;
  }
  if (whole && !Number.isInteger(localPrice)) {
    return `The price in ${name} needs to be a whole number.`;
  }
  // Compared loosely, since 9.99 * 100 isn't exactly 999.
  const minor = localPrice * 100;
  if (Math.abs(minor - Math.round(minor)) > 0.000_01) {
    return `The price in ${name} can have two decimal places at most.`;
  }
  return null;
}
