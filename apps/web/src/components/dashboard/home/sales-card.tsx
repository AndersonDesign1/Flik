"use client";

import { parseAsStringLiteral, useQueryState } from "nuqs";
import { OverviewChart } from "@/components/dashboard/overview-chart";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { ChartPoint } from "@/lib/data";
import { formatMoney } from "@/lib/seller-stats";

export interface SalesPeriod {
  data: ChartPoint[];
  id: "30d" | "12m";
  label: string;
  partialNote: string;
  previous?: ChartPoint[];
  totalMinor: number;
}

/** The home page's sales line, with a 30 day and a 12 month view. */
export function SalesCard({ periods }: { periods: SalesPeriod[] }) {
  // In the URL, so a reload or a shared link keeps the 12 month view.
  const [id, setId] = useQueryState(
    "period",
    parseAsStringLiteral(["30d", "12m"] as const)
      .withDefault("30d")
      .withOptions({ history: "replace" })
  );
  const period = periods.find((p) => p.id === id) ?? periods[0];
  if (!period) {
    return null;
  }

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h3 className="text-body-sm text-muted-foreground">Sales</h3>
          <p className="text-title-2 tabular-nums">
            {formatMoney(period.totalMinor)}
          </p>
        </div>
        <fieldset className="flex gap-1">
          <legend className="sr-only">Period</legend>
          {periods.map((option) => (
            <Button
              aria-pressed={option.id === id}
              className="min-h-11 sm:min-h-8"
              key={option.id}
              onClick={() => setId(option.id === "30d" ? null : option.id)}
              size="sm"
              variant={option.id === id ? "outline" : "ghost"}
            >
              {option.label}
            </Button>
          ))}
        </fieldset>
      </div>
      <OverviewChart
        data={period.data}
        partialLast
        partialNote={period.partialNote}
        previous={period.previous}
      />
    </Card>
  );
}
