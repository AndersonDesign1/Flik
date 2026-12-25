"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import { formatChartDate } from "@/components/charts/format";
import { KpiSparkline } from "@/components/charts/kpi-sparkline";
import { Card } from "@/components/ui/card";
import type { Trend } from "@/components/ui/trend-chip";
import { TrendChip } from "@/components/ui/trend-chip";
import { cn } from "@/lib/utils";

export interface Kpi {
  /** How it moved against the same number of days before, if there's a base. */
  change?: Trend;
  /** How many days the value and series cover. */
  days: number;
  format: (value: number) => string;
  label: string;
  /** One value per day, oldest first, today last. */
  series: number[];
  value: string;
}

const STAGGER = 0.04;
const SPARK_WIDTH = 72;
const ENDS_IN_CENTS = /[.,]\d{2}$/u;
const CENTS_LENGTH = 3;

function dayLabel(index: number, length: number, now: number) {
  const date = new Date(now);
  date.setDate(date.getDate() - (length - 1 - index));
  return formatChartDate(date);
}

/** "$12,480.00" with the cents smaller and lighter, so the dollars lead. */
function Metric({ value }: { value: string }) {
  const cut = value.length - CENTS_LENGTH;
  const parts = ENDS_IN_CENTS.test(value)
    ? { whole: value.slice(0, cut), cents: value.slice(cut) }
    : null;
  return (
    <p className="text-metric truncate tabular-nums">
      {parts ? (
        <>
          {parts.whole}
          <span className="text-muted-foreground text-lg font-medium">
            {parts.cents}
          </span>
        </>
      ) : (
        value
      )}
    </p>
  );
}

function KpiCell({
  index,
  kpi,
  now,
  padded = true,
}: {
  index: number;
  kpi: Kpi;
  now: number;
  padded?: boolean;
}) {
  const [scrub, setScrub] = useState<number | null>(null);
  const shown = scrub === null ? kpi.value : kpi.format(kpi.series[scrub] ?? 0);
  const hasLine = kpi.series.some((value) => value > 0);

  return (
    <div className={cn("flex min-w-0 flex-col gap-2", padded && "bg-card p-5")}>
      <p className="text-body-sm text-muted-foreground truncate">{kpi.label}</p>
      <div className="flex items-end justify-between gap-3">
        <Metric value={shown} />
        {hasLine ? (
          <KpiSparkline
            delay={index * STAGGER}
            label={`${kpi.label}, last ${kpi.days} days`}
            onScrub={setScrub}
            values={kpi.series}
            valueText={(i) =>
              `${dayLabel(i, kpi.series.length, now)}: ${kpi.format(kpi.series[i] ?? 0)}`
            }
            width={SPARK_WIDTH}
          />
        ) : null}
      </div>
      {scrub === null ? (
        <TrendChip
          comparison={`vs previous ${kpi.days} days`}
          trend={kpi.change}
        />
      ) : (
        <p className="text-caption text-muted-foreground">
          {dayLabel(scrub, kpi.series.length, now)}
        </p>
      )}
    </div>
  );
}

/**
 * Up to four numbers, each with how it moved and its days drawn beside it.
 * Scrubbing a line shows that day's number. They share one card split by
 * hairlines, or stand straight on the page when `open`. `alert` is the one
 * thing that needs action, on a muted row.
 */
export function KpiStrip({
  alert,
  kpis,
  now,
  open = false,
}: {
  alert?: ReactNode;
  kpis: Kpi[];
  now: number;
  open?: boolean;
}) {
  if (open) {
    return (
      <div className="flex flex-col gap-6">
        <div className="grid gap-x-12 gap-y-8 md:grid-cols-3">
          {kpis.map((kpi, index) => (
            <KpiCell
              index={index}
              key={kpi.label}
              kpi={kpi}
              now={now}
              padded={false}
            />
          ))}
        </div>
        {alert ? (
          <div className="bg-muted flex flex-wrap items-center gap-3 rounded-xl px-5 py-3">
            {alert}
          </div>
        ) : null}
      </div>
    );
  }
  return (
    <Card className="@container overflow-hidden" padding="none">
      {/* 1px gaps over the border colour draw the hairlines between cells. */}
      <div className="bg-border grid grid-cols-1 gap-px @md:grid-cols-2 @4xl:grid-cols-4">
        {kpis.map((kpi, index) => (
          <KpiCell index={index} key={kpi.label} kpi={kpi} now={now} />
        ))}
      </div>
      {alert ? (
        <div className="bg-muted border-border flex flex-wrap items-center gap-3 border-t px-5 py-3">
          {alert}
        </div>
      ) : null}
    </Card>
  );
}
