import type { Visitor } from "./use-live-store";

export interface LookedAt {
  category: string;
  id: string;
  name: string;
  people: number;
}

/** The products people have open or in their bag, most people first. */
export function lookedAt(people: Visitor[], limit = 6): LookedAt[] {
  const products = new Map<string, LookedAt>();
  for (const { product } of people) {
    if (product) {
      const entry = products.get(product.id) ?? { ...product, people: 0 };
      entry.people += 1;
      products.set(product.id, entry);
    }
  }
  return [...products.values()]
    .sort((a, b) => b.people - a.people || a.name.localeCompare(b.name))
    .slice(0, limit);
}

const SOURCE_NAMES: Record<string, string> = {
  direct: "Your link, or typed in",
  flik: "Browsing Flik",
};

export const sourceName = (name: string) => SOURCE_NAMES[name] ?? name;

export function peopleLine(count: number) {
  if (count === 0) {
    return "Nobody’s in your store right now";
  }
  return count === 1
    ? "1 person in your store now"
    : `${count} people in your store now`;
}

export const everyone = (counts: {
  cart: number;
  checkout: number;
  looking: number;
}) => counts.cart + counts.checkout + counts.looking;
