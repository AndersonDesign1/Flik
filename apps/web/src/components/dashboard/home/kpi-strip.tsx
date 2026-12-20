"use client";

import { useState } from "react";
import { formatChartDate } from "@/components/charts/format";
import { KpiSparkline } from "@/components/charts/kpi-sparkline";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export interface Kpi {
  /** "+12%" against the 30 days before, when there is a base. */
  change?: { label: string; up: boolean };
  format: (value: number) => string;
  label: string;
  /** One value per day, oldest first, today last. */
  series: number[];
  value: string;
}

const STAGGER = 0.04;

function dayLabel(index: number, length: number, now: number) {
  const date = new Date(now);
  date.setDate(date.getDate() - (length - 1 - index));
  return formatChartDate(date);
}

function KpiCell({
  index,
  kpi,
  now,
}: {
  index: number;
  kpi: Kpi;
  now: number;
}) {
  const [scrub, setScrub] = useState<number | null>(null);
  const shown = scrub === null ? kpi.value : kpi.format(kpi.series[scrub] ?? 0);
  const caption =
    scrub === null ? "Last 30 days" : dayLabel(scrub, kpi.series.length, now);
  const hasLine = kpi.series.some((value) => value > 0);

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-body-sm text-muted-foreground truncate">
          {kpi.label}
        </p>
        {kpi.change && scrub === null ? (
          <span
            className={cn(
              "text-data font-medium tabular-nums",
              kpi.change.up ? "text-success" : "text-danger"
            )}
          >
            {kpi.change.label}
          </span>
        ) : null}
      </div>
      <div className="flex items-end justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-title-2 truncate tabular-nums">{shown}</p>
          <p className="text-caption text-muted-foreground">{caption}</p>
        </div>
        {hasLine ? (
          <KpiSparkline
            delay={index * STAGGER}
            label={`${kpi.label}, last 30 days`}
            onScrub={setScrub}
            values={kpi.series}
            valueText={(i) =>
              `${dayLabel(i, kpi.series.length, now)}: ${kpi.format(kpi.series[i] ?? 0)}`
            }
            width={88}
          />
        ) : null}
      </div>
    </div>
  );
}

/**
 * Four numbers in one card, each with its last 30 days drawn beside it.
 * Scrubbing a line shows that day's number in the cell.
 */
export function KpiStrip({ kpis, now }: { kpis: Kpi[]; now: number }) {
  return (
    <Card className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
      {kpis.map((kpi, index) => (
        <KpiCell index={index} key={kpi.label} kpi={kpi} now={now} />
      ))}
    </Card>
  );
}
