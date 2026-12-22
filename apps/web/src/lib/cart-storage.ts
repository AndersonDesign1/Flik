/**
 * The cart as every tab sees it. The saved copy is the real one: each change
 * starts from what's saved now, not from what this tab last showed, so two
 * tabs never undo each other.
 */
export const CART_STORAGE_KEY = "flik-cart";

export interface CartItem {
  id: string;
  image?: string;
  name: string;
  price: number;
  seller: string;
}

type CartStorage = Pick<Storage, "getItem" | "setItem">;

export function parseCart(raw: string | null): CartItem[] {
  try {
    const parsed = JSON.parse(raw ?? "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** Null when the browser won't let us read storage. */
export function readCart(storage: CartStorage): CartItem[] | null {
  try {
    return parseCart(storage.getItem(CART_STORAGE_KEY));
  } catch {
    return null;
  }
}

/** Applies a change to the saved cart and returns the result. */
export function changeCart(
  storage: CartStorage,
  shown: CartItem[],
  change: (items: CartItem[]) => CartItem[]
): CartItem[] {
  const next = change(readCart(storage) ?? shown);
  try {
    storage.setItem(CART_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Storage is full or blocked: the cart still works in this tab.
  }
  return next;
}

export function withItem(items: CartItem[], item: CartItem): CartItem[] {
  return items.some((saved) => saved.id === item.id) ? items : [...items, item];
}

export function withoutItem(items: CartItem[], id: string): CartItem[] {
  return items.filter((item) => item.id !== id);
}

export interface PricedCart {
  /** What checkout will charge, in cents. */
  amountMinor: number;
  items: Array<CartItem & { available: boolean }>;
  totalPrice: number;
}

/** The cart at today's prices. A product missing from them isn't for sale. */
export function priceCart(
  items: CartItem[],
  current: Array<{ price: number; productId: string }> | undefined
): PricedCart {
  const prices = new Map(
    current?.map((entry) => [entry.productId, entry.price])
  );
  const priced = items.map((item) => ({
    ...item,
    available: current === undefined || prices.has(item.id),
    price: prices.get(item.id) ?? item.price,
  }));
  const amountMinor = priced
    .filter((item) => item.available)
    .reduce((sum, item) => sum + Math.round(item.price * 100), 0);
  return { amountMinor, items: priced, totalPrice: amountMinor / 100 };
}
