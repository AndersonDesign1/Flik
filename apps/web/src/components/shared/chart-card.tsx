"use client";

import type { ReactNode } from "react";
import type { TooltipPayload } from "recharts";
import { CartesianGrid, XAxis, YAxis } from "recharts";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface ChartCardProps {
  children: ReactNode;
  className?: string;
  headerAction?: ReactNode;
  height?: number;
  subtitle?: string;
  title: string;
}

export function ChartCard({
  title,
  subtitle,
  children,
  className,
  headerAction,
  height = 280,
}: ChartCardProps) {
  return (
    <Card className={cn("overflow-hidden p-0", className)}>
      <div className="border-border/30 flex items-center justify-between border-b px-5 py-4">
        <div className="flex flex-col gap-0.5">
          <h3 className="text-foreground text-sm font-semibold">{title}</h3>
          {subtitle ? (
            <p className="text-muted-foreground text-xs">{subtitle}</p>
          ) : null}
        </div>
        {headerAction}
      </div>
      <div className="min-h-0 min-w-0 p-5" style={{ height }}>
        {children}
      </div>
    </Card>
  );
}

interface ChartTooltipProps {
  active?: boolean;
  formatter?: (value: number, name: string) => string;
  payload?: TooltipPayload;
}

export function ChartTooltip({
  active,
  payload,
  formatter = (v) => `$${v.toLocaleString()}`,
}: ChartTooltipProps) {
  if (!(active && payload?.length)) {
    return null;
  }

  return (
    <div className="border-border bg-background rounded-lg border px-3 py-2 shadow-lg">
      <div className="flex flex-col gap-1">
        {payload.map((item) => (
          <div className="flex items-center gap-2" key={String(item.name)}>
            <div
              className="size-2 shrink-0 rounded-full"
              style={{ backgroundColor: item.color }}
            />
            <span className="text-foreground text-xs font-medium capitalize">
              {item.name}:
            </span>
            <span className="text-foreground text-xs font-bold tabular-nums">
              {formatter(Number(item.value ?? 0), String(item.name ?? ""))}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function getChartGrid(show = true) {
  if (!show) {
    return null;
  }
  return (
    <CartesianGrid
      stroke="var(--border)"
      strokeDasharray="3 3"
      strokeOpacity={0.4}
      vertical={false}
    />
  );
}

export function getChartXAxis(dataKey = "name") {
  return (
    <XAxis
      axisLine={false}
      dataKey={dataKey}
      fontSize={11}
      fontWeight={400}
      stroke="var(--muted-foreground)"
      tickLine={false}
      tickMargin={12}
    />
  );
}

export function getChartYAxis(formatter?: (value: number) => string) {
  return (
    <YAxis
      axisLine={false}
      fontSize={11}
      fontWeight={400}
      stroke="var(--muted-foreground)"
      tickFormatter={formatter}
      tickLine={false}
      width={50}
    />
  );
}
