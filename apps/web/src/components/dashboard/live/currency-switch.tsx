"use client";

import { CurrencyPicker } from "@/components/currency-picker";

export interface CurrencySwitchProps {
  currencies: string[];
  onChange: (currency: string) => void;
  value: string;
}

/**
 * Which currency a screen's figures are in. Only there when the store has
 * sales in more than one.
 */
export function CurrencySwitch({
  currencies,
  onChange,
  value,
}: CurrencySwitchProps) {
  return currencies.length > 1 ? (
    <CurrencyPicker
      onChange={onChange}
      options={currencies.map((currency) => ({
        label: currency,
        value: currency,
      }))}
      value={value}
    />
  ) : null;
}
