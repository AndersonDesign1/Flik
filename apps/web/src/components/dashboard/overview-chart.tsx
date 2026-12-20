"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ClientOnly } from "@/components/shared/client-only";
import type { ChartPoint } from "@/lib/data";
import { formatCompactMoney, formatMoney } from "@/lib/seller-stats";

interface OverviewChartProps {
  data: ChartPoint[];
}

export function OverviewChart({ data }: OverviewChartProps) {
  if (data.length === 0) {
    return <div className="bg-muted/20 h-[220px] rounded-lg" />;
  }

  return (
    <ClientOnly
      fallback={<div className="bg-muted/20 h-[220px] w-full animate-pulse" />}
    >
      <ResponsiveContainer height={220} minHeight={0} minWidth={0} width="100%">
        <AreaChart
          data={data}
          margin={{ top: 5, right: 5, left: 0, bottom: 0 }}
        >
          <defs>
            <linearGradient id="colorTotal" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.15} />
              <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid
            stroke="var(--border)"
            strokeDasharray="3 3"
            strokeOpacity={0.6}
            vertical={false}
          />
          <XAxis
            axisLine={false}
            dataKey="name"
            fontSize={10}
            fontWeight={400}
            stroke="var(--muted-foreground)"
            tickLine={false}
            tickMargin={8}
          />
          <YAxis
            axisLine={false}
            fontSize={10}
            fontWeight={400}
            stroke="var(--muted-foreground)"
            tickFormatter={(value: number) => formatCompactMoney(value)}
            tickLine={false}
            width={48}
          />
          <Tooltip
            content={({ active, payload }) => {
              if (active && payload?.length) {
                return (
                  <div className="bg-inverse rounded-md px-2.5 py-1.5 shadow-lg">
                    <span className="text-inverse-foreground text-xs font-semibold tabular-nums">
                      {formatMoney(
                        Math.round(Number(payload[0].value ?? 0) * 100)
                      )}
                    </span>
                  </div>
                );
              }
              return null;
            }}
            cursor={{
              stroke: "var(--muted-foreground)",
              strokeWidth: 1,
              strokeDasharray: "4 4",
              opacity: 0.5,
            }}
          />
          <Area
            activeDot={{
              r: 4,
              strokeWidth: 2,
              stroke: "var(--surface-1)",
              fill: "var(--chart-1)",
            }}
            dataKey="total"
            fill="url(#colorTotal)"
            fillOpacity={1}
            stroke="var(--chart-1)"
            strokeWidth={1.5}
            type="monotone"
          />
        </AreaChart>
      </ResponsiveContainer>
    </ClientOnly>
  );
}
