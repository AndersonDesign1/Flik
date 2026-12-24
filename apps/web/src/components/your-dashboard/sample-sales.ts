import type { GoodId } from "@/components/landing/goods";
import { feeOn, GOODS } from "@/components/landing/goods";
import type { Sale } from "@/lib/seller-stats";
import { seededRandom } from "../../../convex/lib/demo/data";

/**
 * Two years of made-up sales for the tour, the same on the server and in every
 * time zone: each date is built and shown in local time.
 */
const YEAR = 2026;
const MONTH = 10;
const DAY = 27;
const DAYS = 750;

export const NOW = new Date(YEAR, MONTH, DAY, 21).getTime();

/** What each sample product counts as in the dashboard. */
export const CATEGORY: Record<GoodId, string> = {
  book: "courses",
  box: "templates",
  can: "design",
  cass: "other",
  font: "design",
};

/** Listed as often as they sell. */
const SOLD: GoodId[] = [
  "box",
  "box",
  "box",
  "can",
  "can",
  "cass",
  "font",
  "book",
];

const BUYERS = [
  "Amara Obi",
  "Jonas Weil",
  "Priya Nair",
  "Tobi Ade",
  "Lucía Prado",
  "Hana Sato",
  "Efe Yıldız",
  "Grace Moyo",
  "Rami Haddad",
  "Ida Lund",
  "Noor Aziz",
];
/** How many different people buy, among which the names above repeat. */
const PEOPLE = 420;

function makeSales(): Sale[] {
  const random = seededRandom(23);
  const sales: Sale[] = [];
  for (let ago = DAYS; ago >= 0; ago -= 1) {
    // It grows from about one order a day to about five.
    const busy = 1 + 4 * (1 - ago / DAYS);
    const count = Math.round(busy * (0.35 + random() * 1.3));
    for (let index = 0; index < count; index += 1) {
      const id = SOLD[Math.floor(random() * SOLD.length)] ?? "box";
      const buyer = Math.floor(random() * PEOPLE);
      const { name, price } = GOODS[id];
      const hour = 7 + Math.floor((index / count) * 13);
      sales.push({
        amountMinor: price,
        buyerEmail: "",
        buyerId: `buyer-${buyer}`,
        buyerName: BUYERS[buyer % BUYERS.length] ?? "",
        currency: "USD",
        items: [{ name, price: price / 100, productId: id }],
        orderId: `sample-${(sales.length * 7919 + 104_729).toString(36).padStart(6, "0")}`,
        paidAt: new Date(
          YEAR,
          MONTH,
          DAY - ago,
          hour,
          Math.floor(random() * 60)
        ).getTime(),
        platformFeeMinor: feeOn(price),
      });
    }
  }
  return sales;
}

export const SALES = makeSales();
