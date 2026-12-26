"use client";

import { CurrencyPicker } from "@/components/currency-picker";
import { useCurrency } from "@/contexts/currency-context";
import { priceIn } from "@/lib/currency";
import { formatPrice } from "@/lib/money";
import type { Currency } from "../../../convex/lib/fees";
import { CURRENCIES, rulesFor } from "../../../convex/lib/fees";
import type { Priced } from "../../../convex/lib/prices";
import { ownPrice } from "../../../convex/lib/prices";

/**
 * A product's price in the visitor's currency, or in dollars if it has no
 * price in it. The old price shows when the product is cheaper than it was.
 * There's only a dollar one, so other prices go without.
 */
export function Price({
  compareAtPrice,
  price,
  priceNgn,
  prices,
}: Priced & { compareAtPrice?: number }) {
  const [wanted] = useCurrency();
  const { amount, currency } = priceIn({ price, priceNgn, prices }, wanted);
  const isReduced =
    currency === "USD" &&
    compareAtPrice !== undefined &&
    compareAtPrice > price;
  return (
    <span className="flex flex-wrap items-baseline gap-x-2 tabular-nums">
      <span className="font-semibold">
        {price === 0 ? "Free" : formatPrice(amount, currency)}
      </span>
      {isReduced ? (
        <s className="opacity-75">
          <span className="sr-only">Was </span>
          {formatPrice(compareAtPrice)}
        </s>
      ) : null}
    </span>
  );
}

const labelOf = (currency: Currency) => {
  const { name } = rulesFor(currency);
  return name.charAt(0).toUpperCase() + name.slice(1);
};

/**
 * Every currency at least one product has a price in, or with `forAll` only
 * those that every paid product has. Gone when dollars are the only one.
 */
export function CurrencySwitch({
  className,
  disabled,
  forAll = false,
  products,
}: {
  className?: string;
  disabled?: boolean;
  forAll?: boolean;
  products: Priced[];
}) {
  const [currency, setCurrency] = useCurrency();
  const paid = products.filter(({ price }) => price > 0);
  const offered = CURRENCIES.filter((option) => {
    const has = (product: Priced) => ownPrice(product, option) !== undefined;
    return forAll ? paid.every(has) : paid.some(has);
  });
  if (paid.length === 0 || offered.length < 2) {
    return null;
  }
  return (
    <CurrencyPicker
      className={className}
      disabled={disabled}
      onChange={setCurrency}
      options={offered.map((option) => ({
        label: labelOf(option),
        value: option,
      }))}
      value={offered.includes(currency) ? currency : "USD"}
    />
  );
}
