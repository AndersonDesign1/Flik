"use client";

import { SegmentedControl } from "@/components/ui/segmented-control";
import { useCurrency } from "@/contexts/currency-context";
import type { Priced } from "@/lib/currency";
import { priceIn } from "@/lib/currency";
import { formatPrice } from "@/lib/money";

/**
 * A product's price in the visitor's currency, or in dollars if it has no
 * naira price. The old price shows when the product is cheaper than it was.
 * There's only a dollar one, so naira prices go without.
 */
export function Price({
  compareAtPrice,
  price,
  priceNgn,
}: Priced & { compareAtPrice?: number }) {
  const [wanted] = useCurrency();
  const { amount, currency } = priceIn({ price, priceNgn }, wanted);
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

/** Naira or dollars, wherever at least one product has both prices. */
export function CurrencySwitch({
  className,
  disabled,
  products,
}: {
  className?: string;
  disabled?: boolean;
  products: Priced[];
}) {
  const [currency, setCurrency] = useCurrency();
  if (!products.some(({ priceNgn }) => priceNgn !== undefined)) {
    return null;
  }
  return (
    <SegmentedControl
      className={className}
      disabled={disabled}
      label="Currency"
      onChange={setCurrency}
      options={[
        { label: "Naira", value: "NGN" },
        { label: "Dollars", value: "USD" },
      ]}
      value={currency}
    />
  );
}
