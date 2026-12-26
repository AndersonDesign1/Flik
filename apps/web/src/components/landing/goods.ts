import {
  FEE_FIXED_MINOR,
  FEE_LEVELS,
  feeOnSale,
} from "../../../convex/lib/fees";

/** The five sample products that travel through the home page. */
export const GOODS = {
  box: {
    alt: "Brand starter kit in its box",
    file: "brand-starter-kit.zip",
    kind: "Templates",
    line: "Kits, icon packs and slides. Upload the file once and sell it as often as you like.",
    name: "Brand starter kit",
    price: 2900,
    tint: "bg-tint-violet",
  },
  can: {
    alt: "Film canister labelled Golden hour",
    file: "golden-hour.zip",
    kind: "Presets",
    line: "Looks for photo and video. Customers download them the moment they pay.",
    name: "Golden hour",
    price: 1200,
    tint: "bg-tint-peach",
  },
  cass: {
    alt: "Cassette labelled Night bus",
    file: "night-bus.zip",
    kind: "Sounds",
    line: "Samples, loops and drum kits. One link carries the whole folder.",
    name: "Night bus drum kit",
    price: 1800,
    tint: "bg-tint-pink",
  },
  book: {
    alt: "Book titled Pricing your work",
    file: "pricing-your-work.pdf",
    kind: "Courses",
    line: "Courses, guides and memberships. Charge once or every month.",
    name: "Pricing your work",
    price: 4900,
    tint: "bg-tint-blue",
  },
  font: {
    alt: "Wood type block with the letter a",
    file: "oda-grotesk.zip",
    kind: "Fonts",
    line: "Type families and single weights. The licence file goes out with the font.",
    name: "Oda Grotesk",
    price: 2400,
    tint: "bg-tint-sand",
  },
} as const;

export type GoodId = keyof typeof GOODS;

export const goodImage = (id: GoodId) => `/landing/${id}.webp`;

/** The part of the fee that's the same on every sale, in cents. */
export const FIXED_FEE = FEE_FIXED_MINOR;

/** What Flik takes from a new store, payment processing included. */
export const FIRST_PERCENT: number = FEE_LEVELS[0].percent;

/** Free products have no fee, and nothing sells for a single cent. */
export const feeOn = (cents: number, percent = FIRST_PERCENT) =>
  cents > 1 ? feeOnSale(cents, percent) : 0;

export const keepOf = (cents: number, percent = FIRST_PERCENT) =>
  cents - feeOn(cents, percent);

/** $29.00, or $29 with `whole` when there are no cents to show. */
export function usd(cents: number, whole = false) {
  const digits = whole && cents % 100 === 0 ? 0 : 2;
  return new Intl.NumberFormat("en-US", {
    currency: "USD",
    minimumFractionDigits: digits,
    style: "currency",
  }).format(cents / 100);
}

/** Where every store lives, up to its own name. */
export const STORE_ADDRESS = "flikapp.xyz/store/";
