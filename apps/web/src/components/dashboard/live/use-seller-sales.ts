"use client";

import { useQuery } from "convex/react";
import { parseAsString, useQueryState } from "nuqs";
import { useState } from "react";
import type { Sale } from "@/lib/seller-stats";
import { currenciesOf, pickCurrency, salesIn } from "@/lib/seller-stats";
import { api } from "../../../../convex/_generated/api";
import type { CurrencySwitchProps } from "./currency-switch";

/**
 * The seller's paid orders, kept live by Convex. Every card measures from
 * the same `now`: when the page opened, or the newest payment if one has
 * come in since, so a live sale counts in the totals straight away.
 *
 * `sales` are the ones in the chosen currency, safe to add up. `allSales`
 * hold every currency, for lists of single sales.
 */
export function useSellerSales() {
  const result = useQuery(api.dashboard.listMySales, {});
  const [openedAt] = useState(() => Date.now());
  // In the URL, so a reload keeps it.
  const [chosen, setChosen] = useQueryState(
    "currency",
    parseAsString.withOptions({ history: "replace" })
  );
  const allSales = (result?.sales ?? []) as Sale[];
  const currencies = currenciesOf(allSales);
  // Held from the first load, so a sale in the other currency doesn't swap
  // every figure while someone is reading them.
  const [start, setStart] = useState<string>();
  if (start === undefined && currencies[0]) {
    setStart(currencies[0]);
  }
  const currency = pickCurrency(currencies, chosen, start);

  const newestPaidAt = allSales[0]?.paidAt ?? 0;
  const now = Math.max(openedAt, newestPaidAt);
  const currencySwitch: CurrencySwitchProps = {
    currencies: [...currencies].sort(),
    onChange: setChosen,
    value: currency,
  };
  return {
    allSales,
    currency,
    currencySwitch,
    isLoading: result === undefined,
    hasStore: result?.hasStore ?? false,
    sales: salesIn(allSales, currency),
    truncated: result?.truncated ?? false,
    now,
  };
}
