/**
 * Made-up visitors for the demo store. Nobody can walk into the demo shop, so
 * its live numbers are worked out from the clock: the same second always
 * shows the same people, and they move from looking to cart to checkout.
 */
import type { Id } from "../../_generated/dataModel";

type Stage = "looking" | "cart" | "checkout";

interface DemoPerson {
  cart: Id<"products">[];
  id: string;
  productId?: Id<"products">;
  stage: Stage;
  startedAt: number;
}

const PEOPLE = 14;
const SHORTEST_MS = 150_000;
const STEP_MS = 23_000;
const VISITS_PER_HOUR = 13;

/** Where each kind of visitor is as their visit goes on, as shares of it. */
const LOOKS = 0.55;
const CARTS = 0.8;
const LEAVES = 0.92;

export function demoPeople(
  now: number,
  products: readonly { _id: Id<"products"> }[]
): DemoPerson[] {
  if (products.length === 0) {
    return [];
  }
  const people: DemoPerson[] = [];
  for (let slot = 0; slot < PEOPLE; slot += 1) {
    const length = SHORTEST_MS + slot * STEP_MS;
    const shifted = now + slot * 47_000;
    const turn = Math.floor(shifted / length);
    const along = (shifted % length) / length;
    // Every third visitor fills a cart, and every other one of those pays.
    const buys = (slot + turn) % 3 === 0;
    const pays = buys && (slot + turn) % 2 === 0;
    let stage: Stage = "looking";
    if (buys && along > LOOKS) {
      stage = pays && along > CARTS ? "checkout" : "cart";
    }
    const product = products[(slot * 5 + turn) % products.length];
    if (product && along < LEAVES) {
      people.push({
        cart: stage === "looking" ? [] : [product._id],
        id: `demo-${slot}-${turn}`,
        productId: product._id,
        stage,
        startedAt: turn * length - slot * 47_000,
      });
    }
  }
  return people;
}

export function demoToday(now: number, dayStart: number, orders: number) {
  const hours = Math.max(0, now - dayStart) / 3_600_000;
  const checkouts = orders + Math.round(hours * 0.4);
  const carts = checkouts + Math.round(hours * 1.1);
  const visits = carts + Math.round(hours * VISITS_PER_HOUR);
  const share = (part: number) => Math.round(visits * part);
  const sources = [
    { name: "direct", visits: share(0.41) },
    { name: "flik", visits: share(0.33) },
    { name: "newsletter.example", visits: share(0.26) },
  ].filter((source) => source.visits > 0);
  return { carts, checkouts, sources, visits };
}
