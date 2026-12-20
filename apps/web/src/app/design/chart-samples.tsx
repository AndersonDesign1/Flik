"use client";

import { useState } from "react";
import type { ChartState } from "@/components/charts/chart-frame";
import { ChartFrame } from "@/components/charts/chart-frame";
import { SUMMARY_SPACE } from "@/components/charts/chart-summary";
import { formatChartDate, formatChartValue } from "@/components/charts/format";
import { KpiSparkline } from "@/components/charts/kpi-sparkline";
import { PayoutRing } from "@/components/charts/payout-ring";
import { RevenueBars } from "@/components/charts/revenue-bars";
import { TrendArea } from "@/components/charts/trend-area";
import type { ChartDatum } from "@/components/charts/types";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

// Sample data for the design page. Deterministic, so the server and the
// browser render the same chart.

const END = new Date(2026, 11, 20);

function day(offset: number) {
  return new Date(END.getFullYear(), END.getMonth(), END.getDate() - offset);
}

function sales(offset: number, seed: number) {
  const wave =
    Math.sin((offset + seed) / 3.1) * 90 + Math.cos(offset / 1.7) * 40;
  return Math.max(0, Math.round((240 + wave + (seed % 7) * 11) * 100) / 100);
}

function series(days: number, seed = 0): ChartDatum[] {
  return Array.from({ length: days }, (_, i) => {
    const offset = days - 1 - i;
    const date = day(offset + seed);
    return {
      key: date.toISOString().slice(0, 10),
      label: formatChartDate(date),
      value: sales(offset, seed),
    };
  });
}

const RANGES = [7, 30, 90] as const;
type Range = (typeof RANGES)[number];

const KPIS = [
  { label: "Sales", values: series(30).map((d) => d.value), value: 7480 },
  {
    label: "Orders",
    values: series(30, 3).map((d) => (d.value ?? 0) / 20),
    value: 312,
  },
  { label: "Refunds", values: [], value: 0 },
];

const STATES: { label: string; state: ChartState }[] = [
  { label: "Loading", state: "loading" },
  { label: "Empty", state: "empty" },
  { label: "Error", state: "error" },
  { label: "Ready", state: "ready" },
];

/** The chart kit on sample data, for the design page. */
export function ChartSamples() {
  const [range, setRange] = useState<Range>(30);
  const [frameState, setFrameState] = useState<ChartState>("loading");
  const [scrubbed, setScrubbed] = useState<Record<string, number | null>>({});

  const current = series(range);
  const previous = series(range, range).map((d) => d.value);
  const bars = series(14);

  return (
    <div className="flex flex-col gap-6">
      <Card className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h3 className="text-muted-foreground text-sm font-medium">
              TrendArea
            </h3>
            <p className="text-2xl font-semibold tracking-tight tabular-nums">
              {formatChartValue(
                current.reduce((sum, d) => sum + (d.value ?? 0), 0)
              )}
            </p>
          </div>
          <div className="flex gap-1">
            {RANGES.map((option) => (
              <Button
                aria-pressed={range === option}
                key={option}
                onClick={() => setRange(option)}
                size="sm"
                variant={range === option ? "secondary" : "ghost"}
              >
                {option} days
              </Button>
            ))}
          </div>
        </div>
        <TrendArea
          data={current}
          label={`Sales, last ${range} days`}
          partialLast
          previous={previous}
          reveal="hero"
          unit="day"
        />
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="flex flex-col gap-4">
          <h3 className="text-muted-foreground text-sm font-medium">
            RevenueBars
          </h3>
          <RevenueBars
            data={bars}
            label="Daily sales, last 14 days"
            partialLast
            unit="day"
          />
        </Card>
        <Card className="flex flex-col gap-4">
          <h3 className="text-muted-foreground text-sm font-medium">
            PayoutRing
          </h3>
          <PayoutRing
            centerLabel="On the way"
            centerValue={18_420}
            label="Payouts by status"
            segments={[
              {
                amount: 92_310,
                key: "completed",
                label: "Completed",
                tone: "success",
                value: 184,
              },
              {
                amount: 11_200,
                key: "processing",
                label: "Processing",
                tone: "info",
                value: 21,
              },
              {
                amount: 7220,
                key: "pending",
                label: "Pending",
                tone: "warning",
                value: 14,
              },
              {
                amount: 40,
                key: "failed",
                label: "Failed",
                tone: "danger",
                value: 1,
              },
            ]}
          />
        </Card>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {KPIS.map((kpi, index) => {
          const at = scrubbed[kpi.label] ?? null;
          const shown =
            at === null ? kpi.value : Math.round(kpi.values[at] ?? 0);
          return (
            <Card
              className="flex items-end justify-between gap-4"
              key={kpi.label}
            >
              <div className="flex flex-col gap-1">
                <span className="text-muted-foreground text-xs">
                  {kpi.label}
                </span>
                <span className="text-xl font-semibold tabular-nums">
                  {kpi.label === "Orders"
                    ? formatChartValue(shown, "full", "count")
                    : formatChartValue(shown)}
                </span>
              </div>
              <KpiSparkline
                delay={index * 0.04}
                label={`${kpi.label}, last 30 days`}
                onScrub={(point) =>
                  setScrubbed((all) => ({ ...all, [kpi.label]: point }))
                }
                values={kpi.values}
              />
            </Card>
          );
        })}
      </div>

      <Card className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h3 className="text-muted-foreground text-sm font-medium">
            ChartFrame states
          </h3>
          <div className="flex gap-1">
            {STATES.map(({ label, state }) => (
              <Button
                aria-pressed={frameState === state}
                key={state}
                onClick={() => setFrameState(state)}
                size="sm"
                variant={frameState === state ? "secondary" : "ghost"}
              >
                {label}
              </Button>
            ))}
          </div>
        </div>
        <ChartFrame
          emptyAction={
            <Button size="sm" variant="outline">
              Share your store link
            </Button>
          }
          height={180 + SUMMARY_SPACE}
          onRetry={() => setFrameState("loading")}
          state={frameState}
        >
          <TrendArea data={series(30, 5)} label="Sales, last 30 days" />
        </ChartFrame>
      </Card>
    </div>
  );
}
