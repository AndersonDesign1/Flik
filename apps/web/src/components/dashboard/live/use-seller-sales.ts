"use client";

import { useQuery } from "convex/react";
import { useState } from "react";
import type { Sale } from "@/lib/seller-stats";
import { api } from "../../../../convex/_generated/api";

/**
 * The seller's paid orders, kept live by Convex. Every card measures from
 * the same `now`: when the page opened, or the newest payment if one has
 * come in since, so a live sale counts in the totals straight away.
 */
export function useSellerSales() {
  const result = useQuery(api.dashboard.listMySales, {});
  const [openedAt] = useState(() => Date.now());
  const newestPaidAt = result?.sales[0]?.paidAt ?? 0;
  const now = Math.max(openedAt, newestPaidAt);
  return {
    isLoading: result === undefined,
    hasStore: result?.hasStore ?? false,
    sales: (result?.sales ?? []) as Sale[],
    truncated: result?.truncated ?? false,
    now,
  };
}
