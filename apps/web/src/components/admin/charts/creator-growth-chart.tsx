"use client";

import {
  Bar,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import {
  ChartCard,
  ChartTooltip,
  getChartGrid,
  getChartXAxis,
  getChartYAxis,
} from "@/components/shared/chart-card";
import { ClientOnly } from "@/components/shared/client-only";

interface DataPoint {
  active: number;
  churned: number;
  month: string;
  signups: number;
}

interface CreatorGrowthChartProps {
  data: DataPoint[];
}

export function CreatorGrowthChart({ data }: CreatorGrowthChartProps) {
  const dataWithNetGrowth = data.map((d) => ({
    ...d,
    netGrowth: d.signups - d.churned,
  }));

  return (
    <ChartCard
      height={300}
      subtitle="New signups, active creators, and churn rate"
      title="Creator Growth"
    >
      <ClientOnly
        fallback={<div className="bg-muted/20 h-full w-full animate-pulse" />}
      >
        <ResponsiveContainer
          height="100%"
          minHeight={0}
          minWidth={0}
          width="100%"
        >
          <ComposedChart
            data={dataWithNetGrowth}
            margin={{ top: 5, right: 10, left: 5, bottom: 0 }}
          >
            {getChartGrid()}
            {getChartXAxis("month")}
            {getChartYAxis((v) => v.toLocaleString())}
            <Tooltip
              content={({ active, payload }) => (
                <ChartTooltip
                  active={active}
                  formatter={(v) => v.toLocaleString()}
                  payload={payload}
                />
              )}
            />
            <Bar
              barSize={12}
              dataKey="signups"
              fill="var(--success)"
              name="signups"
              radius={[4, 4, 0, 0]}
              stackId="a"
            />
            <Bar
              barSize={12}
              dataKey="churned"
              fill="var(--danger)"
              name="churned"
              radius={[4, 4, 0, 0]}
              stackId="b"
            />
            <Line
              dataKey="active"
              dot={false}
              name="active"
              stroke="var(--chart-1)"
              strokeWidth={2}
              type="monotone"
            />
          </ComposedChart>
        </ResponsiveContainer>
      </ClientOnly>
    </ChartCard>
  );
}
