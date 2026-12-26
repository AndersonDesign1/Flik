"use client";

import { CurrencySwitch } from "@/components/storefront/price";
import type { CartItem } from "@/contexts/cart-context";
import { useCurrency } from "@/contexts/currency-context";
import { priceBag, priceIn } from "@/lib/currency";
import { formatPrice } from "@/lib/money";
import { rulesFor } from "../../../convex/lib/fees";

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

/** Switches the bag's currency, or says why it can't be in the wanted one. */
export function BagCurrency({
  disabled,
  inDollarsFor,
  items,
}: {
  disabled?: boolean;
  inDollarsFor?: string;
  items: CartItem[];
}) {
  const [wanted] = useCurrency();
  return (
    <>
      {inDollarsFor ? (
        <p className="text-body-sm text-muted-foreground text-pretty">
          {inDollarsFor} has no price in {rulesFor(wanted).name}, so your bag is
          in US dollars.
        </p>
      ) : null}
      <CurrencySwitch
        className="self-start"
        disabled={disabled}
        forAll
        products={items}
      />
    </>
  );
}
