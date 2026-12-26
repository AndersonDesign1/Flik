"use client";

import { CurrencySwitch } from "@/components/storefront/price";
import type { CartItem } from "@/contexts/cart-context";
import { useCurrency } from "@/contexts/currency-context";
import { priceBag, priceIn, sellsInNaira } from "@/lib/currency";
import { formatPrice } from "@/lib/money";

/** What the bag costs in the visitor's currency, ready to show and to pay. */
export function useBagPrice(items: CartItem[]) {
  const [wanted] = useCurrency();
  const { currency, inDollarsFor, total } = priceBag(items, wanted);
  return {
    currency,
    inDollarsFor,
    isFree: total === 0,
    priceOf: (item: CartItem) =>
      item.price === 0
        ? "Free"
        : formatPrice(priceIn(item, currency).amount, currency),
    total: formatPrice(total, currency),
  };
}

/** Switches the bag's currency, or says why it can't be in naira. */
export function BagCurrency({
  disabled,
  inDollarsFor,
  items,
}: {
  disabled?: boolean;
  inDollarsFor?: string;
  items: CartItem[];
}) {
  if (inDollarsFor) {
    return (
      <p className="text-body-sm text-muted-foreground text-pretty">
        {inDollarsFor} has no naira price, so your bag is in dollars.
      </p>
    );
  }
  // Naira is only a choice when the whole bag can be paid in it.
  return items.every(sellsInNaira) ? (
    <CurrencySwitch
      className="self-start"
      disabled={disabled}
      products={items}
    />
  ) : null;
}
