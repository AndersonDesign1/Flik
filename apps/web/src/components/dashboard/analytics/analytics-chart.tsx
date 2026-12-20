"use client";

import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ClientOnly } from "@/components/shared/client-only";
import type { ChartPoint } from "@/lib/data";
import { formatCompactMoney, formatMoney } from "@/lib/seller-stats";

interface AnalyticsChartProps {
  data: ChartPoint[];
}

export function AnalyticsChart({ data }: AnalyticsChartProps) {
  if (data.length === 0) {
    return <div className="bg-muted/20 h-[280px] rounded-lg" />;
  }

  return (
    <ClientOnly
      fallback={<div className="bg-muted/20 h-[280px] w-full animate-pulse" />}
    >
      <ResponsiveContainer height={280} minHeight={0} minWidth={0} width="100%">
        <BarChart data={data} margin={{ top: 5, right: 5, left: 0, bottom: 0 }}>
          <XAxis
            axisLine={false}
            dataKey="name"
            fontSize={11}
            fontWeight={400}
            stroke="var(--muted-foreground)"
            tickLine={false}
            tickMargin={12}
          />
          <YAxis
            axisLine={false}
            fontSize={11}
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
                  <div className="bg-inverse rounded-lg px-3 py-2 shadow-lg">
                    <span className="text-inverse-foreground text-sm font-bold tabular-nums">
                      {formatMoney(
                        Math.round(Number(payload[0].value ?? 0) * 100)
                      )}
                    </span>
                  </div>
                );
              }
              return null;
            }}
            cursor={{ fill: "var(--muted)", opacity: 0.3 }}
          />
          <Bar dataKey="total" radius={[4, 4, 0, 0]}>
            {data.map((point, index) => (
              <Cell
                fill={
                  index === data.length - 1
                    ? "var(--chart-1)"
                    : "var(--chart-bar)"
                }
                key={point.name}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ClientOnly>
  );
}
