"use client";

import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import {
  CurrencyEurIcon as CurrencyEur,
  CurrencyGbpIcon as CurrencyGbp,
  CurrencyNgnIcon as CurrencyNgn,
  MoneyIcon as Money,
  XIcon as X,
} from "@phosphor-icons/react/ssr";
import { useQuery } from "convex/react";
import { useState } from "react";
import {
  Field,
  MoneyInput,
} from "@/components/dashboard/products/product-form-parts";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatPriceMinor } from "@/lib/money";
import type { LocalInputs } from "@/lib/product-price";
import { readAmount } from "@/lib/product-price";
import { api } from "../../../../convex/_generated/api";
import type { Currency, LocalCurrency } from "../../../../convex/lib/fees";
import {
  feeLevelFor,
  feeOnSale,
  feesFor,
  LOCAL_CURRENCIES,
  localPriceProblem,
  priceProblem,
  rulesFor,
  tallyOf,
} from "../../../../convex/lib/fees";

/** What the seller sold lately, by the way it's added up. */
type Sold = Record<"NGN" | "USD", number> | undefined;

/**
 * "You keep $25.60 of each sale after Flik’s 10% + $0.50 fee." Nothing until
 * the seller's sales are in, since their fee depends on them.
 */
function keepLine(amount: number, currency: Currency, sold: Sold) {
  const minor = Math.round(amount * 100);
  if (minor <= 1 || sold === undefined) {
    return null;
  }
  const { fixedFromMinor, fixedMinor } = feesFor(currency);
  const { percent } = feeLevelFor(sold[tallyOf(currency)], currency);
  const fee =
    fixedMinor > 0 && minor >= fixedFromMinor
      ? `${percent}% + ${formatPriceMinor(fixedMinor, currency)}`
      : `${percent}%`;
  const kept = minor - feeOnSale(minor, percent, currency);
  return `You keep ${formatPriceMinor(kept, currency)} of each sale after Flik’s ${fee} fee.`;
}

const HOW_PAID = {
  card: "Customers pay by card, and it reaches you in US dollars.",
  mobile: "Customers pay by mobile money, and it reaches you in US dollars.",
  naira:
    "Customers pay by Nigerian card, bank transfer or OPay. OPay payments can’t be refunded.",
};

const ICONS: Partial<Record<Currency, PhosphorIcon>> = {
  EUR: CurrencyEur,
  GBP: CurrencyGbp,
  NGN: CurrencyNgn,
};

/** The dollar price in another currency, roughly, to two figures: "1,200". */
function roughly(dollars: number, currency: Currency) {
  const { perDollar } = rulesFor(currency);
  return Number((dollars * perDollar).toPrecision(2)).toString();
}

/** One optional price in a currency other than dollars. */
function LocalPriceField({
  currency,
  dollars,
  onChange,
  onRemove,
  sold,
  value,
}: {
  currency: LocalCurrency;
  dollars: number | null;
  onChange: (value: string) => void;
  onRemove?: () => void;
  sold: Sold;
  value: string;
}) {
  const { kind, name } = rulesFor(currency);
  const amount = readAmount(value);
  const line =
    amount === null
      ? null
      : (localPriceProblem(dollars ?? 1, amount, currency) ??
        keepLine(amount, currency, sold));
  const id = `price${currency}`;

  return (
    <Field
      hint={[line ?? (onRemove ? null : "Optional."), HOW_PAID[kind]]
        .filter(Boolean)
        .join(" ")}
      htmlFor={id}
      label={`Price in ${name}`}
    >
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <MoneyInput
            describedBy={`${id}-hint`}
            icon={ICONS[currency] ?? Money}
            id={id}
            onChange={onChange}
            placeholder={
              dollars ? `About ${roughly(dollars, currency)}…` : undefined
            }
            value={value}
          />
        </div>
        {onRemove ? (
          <Button
            aria-label={`Remove the price in ${name}`}
            onClick={onRemove}
            size="icon"
            type="button"
            variant="ghost"
          >
            <X aria-hidden className="size-4" />
          </Button>
        ) : null}
      </div>
    </Field>
  );
}

/** What a product costs in dollars and elsewhere, and what it cost before. */
export function PriceFields({
  comparePrice,
  localPrices,
  onComparePriceChange,
  onLocalPricesChange,
  onPriceChange,
  price,
}: {
  comparePrice: string;
  localPrices: LocalInputs;
  onComparePriceChange: (value: string) => void;
  onLocalPricesChange: (value: LocalInputs) => void;
  onPriceChange: (value: string) => void;
  price: string;
}) {
  // The fee this seller is on now, the way checkout works it out.
  const sold = useQuery(api.payments.mySalesForFee);
  // The list goes back to its placeholder after each one that's added.
  const [added, setAdded] = useState(0);
  const dollars = readAmount(price);
  const setLocal = (currency: LocalCurrency, value: string | undefined) =>
    onLocalPricesChange({ ...localPrices, [currency]: value });
  // Naira always has its field. The others are there once they're added.
  const shown = LOCAL_CURRENCIES.filter(
    (currency) => currency === "NGN" || localPrices[currency] !== undefined
  );
  const rest = LOCAL_CURRENCIES.filter((currency) => !shown.includes(currency));

  return (
    <>
      <Field
        hint={
          (dollars === null
            ? null
            : (priceProblem(dollars) ?? keepLine(dollars, "USD", sold))) ??
          "Enter 0 to give it away for free."
        }
        htmlFor="price"
        label="Price in US dollars"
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
        hint="Shown crossed out beside the dollar price. Leave it empty for no sale price."
        htmlFor="comparePrice"
        label="Was, in US dollars (optional)"
      >
        <MoneyInput
          describedBy="comparePrice-hint"
          id="comparePrice"
          onChange={onComparePriceChange}
          value={comparePrice}
        />
      </Field>
      {dollars === 0 ? null : (
        <fieldset className="border-border flex min-w-0 flex-col gap-5 border-t pt-5">
          <legend className="sr-only">Prices for other countries</legend>
          <div className="flex flex-col gap-1">
            <p aria-hidden className="text-label text-pretty">
              Prices for other countries
            </p>
            <p className="text-caption text-muted-foreground text-pretty">
              Customers see the price for their country and can switch to any
              other. Without one, they pay in US dollars.
            </p>
          </div>
          {shown.map((currency) => (
            <LocalPriceField
              currency={currency}
              dollars={dollars}
              key={currency}
              onChange={(value) => setLocal(currency, value)}
              onRemove={
                currency === "NGN"
                  ? undefined
                  : () => setLocal(currency, undefined)
              }
              sold={sold}
              value={localPrices[currency] ?? ""}
            />
          ))}
          {rest.length > 0 ? (
            <Select
              key={added}
              onValueChange={(picked) => {
                const currency = rest.find((entry) => entry === picked);
                if (currency) {
                  setLocal(currency, "");
                  setAdded((count) => count + 1);
                }
              }}
            >
              <SelectTrigger
                aria-label="Add a price in another currency"
                className="w-full"
                size="lg"
              >
                <SelectValue placeholder="Add another currency" />
              </SelectTrigger>
              <SelectContent>
                {rest.map((currency) => (
                  <SelectItem key={currency} value={currency}>
                    {`${rulesFor(currency).name} (${currency})`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : null}
        </fieldset>
      )}
    </>
  );
}
