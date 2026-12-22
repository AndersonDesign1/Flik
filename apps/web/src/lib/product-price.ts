/**
 * Checks the price fields of the product forms before saving. A blank price
 * is a mistake, not a free product: free has to be an explicit 0.
 */
export type PriceCheck =
  | { ok: true; price: number; compareAtPrice?: number }
  | { ok: false; field: "price" | "compareAtPrice"; message: string };

const NUMBER = /^\d+(?:\.\d{1,2})?$/u;

function readAmount(raw: string): number | null {
  const value = raw.trim().replace(/,/gu, "");
  return NUMBER.test(value) ? Number(value) : null;
}

export function checkPrices(
  priceInput: string,
  compareInput: string
): PriceCheck {
  if (!priceInput.trim()) {
    return {
      ok: false,
      field: "price",
      message: "Add a price. Enter 0 to give it away for free.",
    };
  }
  const price = readAmount(priceInput);
  if (price === null) {
    return {
      ok: false,
      field: "price",
      message: "The price needs to be a number, like 12 or 12.50.",
    };
  }
  // Flik's fee is at least a cent and has to be less than the sale.
  if (Math.round(price * 100) === 1) {
    return {
      ok: false,
      field: "price",
      message: "The lowest price is $0.02. Enter 0 to give it away for free.",
    };
  }
  if (!compareInput.trim()) {
    return { ok: true, price };
  }
  const compareAtPrice = readAmount(compareInput);
  if (compareAtPrice === null) {
    return {
      ok: false,
      field: "compareAtPrice",
      message: "The “was” price needs to be a number, like 20 or 19.99.",
    };
  }
  if (compareAtPrice > 0 && compareAtPrice < price) {
    return {
      ok: false,
      field: "compareAtPrice",
      message: "The “was” price needs to be at least the price.",
    };
  }
  return { ok: true, price, compareAtPrice };
}
