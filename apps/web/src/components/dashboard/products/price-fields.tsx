"use client";

import { CurrencyNgnIcon as CurrencyNgn } from "@phosphor-icons/react/ssr";
import { useQuery } from "convex/react";
import {
  Field,
  MoneyInput,
} from "@/components/dashboard/products/product-form-parts";
import { formatPriceMinor } from "@/lib/money";
import { readAmount } from "@/lib/product-price";
import { api } from "../../../../convex/_generated/api";
import type { Currency } from "../../../../convex/lib/fees";
import {
  FEES,
  feeLevelFor,
  feeOnSale,
  priceNgnProblem,
  priceProblem,
} from "../../../../convex/lib/fees";

/**
 * "You keep $25.60 of each sale after Flik’s 10% + $0.50 fee." Nothing until
 * the seller's sales are in, since their fee depends on them.
 */
function keepLine(amount: number, currency: Currency, soldMinor?: number) {
  const minor = Math.round(amount * 100);
  if (minor <= 1 || soldMinor === undefined) {
    return null;
  }
  const { fixedFromMinor, fixedMinor } = FEES[currency];
  const { percent } = feeLevelFor(soldMinor, currency);
  const fee =
    minor >= fixedFromMinor
      ? `${percent}% + ${formatPriceMinor(fixedMinor, currency)}`
      : `${percent}%`;
  const kept = minor - feeOnSale(minor, percent, currency);
  return `You keep ${formatPriceMinor(kept, currency)} of each sale after Flik’s ${fee} fee.`;
}

/** What a product costs in dollars, in naira, and what it cost before. */
export function PriceFields({
  comparePrice,
  onComparePriceChange,
  onPriceChange,
  onPriceNgnChange,
  price,
  priceNgn,
}: {
  comparePrice: string;
  onComparePriceChange: (value: string) => void;
  onPriceChange: (value: string) => void;
  onPriceNgnChange: (value: string) => void;
  price: string;
  priceNgn: string;
}) {
  // The fee this seller is on now, the way checkout works it out.
  const sold = useQuery(api.payments.mySalesForFee);
  const dollars = readAmount(price);
  const isFree = dollars === 0;
  const naira = readAmount(priceNgn);

  return (
    <>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
        <Field
          hint={
            (dollars === null
              ? null
              : (priceProblem(dollars) ??
                keepLine(dollars, "USD", sold?.USD))) ??
            "Enter 0 to give it away for free."
          }
          htmlFor="price"
          label="Price in dollars"
        >
          <MoneyInput
            describedBy="price-hint"
            id="price"
            onChange={onPriceChange}
            placeholder="0.00"
            required
            value={price}
          />
        </Field>
        <Field
          hint={
            isFree
              ? "It’s free in naira too."
              : `${
                  (naira === null
                    ? null
                    : (priceNgnProblem(dollars ?? 1, naira) ??
                      keepLine(naira, "NGN", sold?.NGN))) ??
                  "Optional. Lets customers pay by Nigerian card, bank transfer or OPay."
                } OPay payments can’t be refunded.`
          }
          htmlFor="priceNgn"
          label="Price in naira"
        >
          <MoneyInput
            describedBy="priceNgn-hint"
            disabled={isFree}
            icon={CurrencyNgn}
            id="priceNgn"
            onChange={onPriceNgnChange}
            value={isFree ? "" : priceNgn}
          />
        </Field>
      </div>
      <Field
        hint="Shown crossed out beside the dollar price. Leave it empty for no sale price."
        htmlFor="comparePrice"
        label="Was, in dollars (optional)"
      >
        <MoneyInput
          describedBy="comparePrice-hint"
          id="comparePrice"
          onChange={onComparePriceChange}
          value={comparePrice}
        />
      </Field>
    </>
  );
}
