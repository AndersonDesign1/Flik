"use client";

import { parseAsNumberLiteral, useQueryState } from "nuqs";
import type { KpiPeriod } from "@/components/dashboard/home/metrics";
import { KPI_PERIODS } from "@/components/dashboard/home/metrics";

/**
 * The KPI window, kept in the URL as `days` so a reload or a shared link
 * keeps it. It's apart from the sales chart's own `period`.
 */
export function useKpiPeriod() {
  const [days, setDays] = useQueryState(
    "days",
    parseAsNumberLiteral(KPI_PERIODS)
      .withDefault(30)
      .withOptions({ history: "replace" })
  );
  const choose = (value: string) => {
    const next = Number(value) as KpiPeriod;
    setDays(next === 30 ? null : next);
  };
  return [days as KpiPeriod, choose] as const;
}
