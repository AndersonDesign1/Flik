"use client";

import { useQuery } from "convex/react";
import { useState } from "react";
import type { Sale } from "@/lib/seller-stats";
import { api } from "../../../../convex/_generated/api";

/**
 * The seller's paid orders, kept live by Convex. `now` is fixed for the
 * page's life so every card measures the same 30 days.
 */
export function useSellerSales() {
  const result = useQuery(api.dashboard.listMySales, {});
  const [now] = useState(() => Date.now());
  return {
    isLoading: result === undefined,
    hasStore: result?.hasStore ?? false,
    sales: (result?.sales ?? []) as Sale[],
    truncated: result?.truncated ?? false,
    now,
  };
}
