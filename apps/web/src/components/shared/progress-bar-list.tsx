"use client";

import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import {
  ArrowUpRightIcon as ArrowUpRight,
  TrendUpIcon as TrendingUp,
} from "@phosphor-icons/react/ssr";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export interface ProgressBarItem {
  color: string;
  icon?: PhosphorIcon | string;
  name: string;
  percent: number;
  value: number;
}

interface ProgressBarListProps {
  emptyMessage?: string;
  formatValue?: (value: number) => string;
  items: ProgressBarItem[];
  onViewAll?: () => void;
  title: string;
  totalValue?: string;
  trend?: string;
  trendLabel?: string;
  viewAllLabel?: string;
}

export function ProgressBarList({
  title,
  totalValue,
  trend,
  trendLabel,
  items,
  viewAllLabel = "View All",
  onViewAll,
  formatValue = (v) => v.toLocaleString(),
  emptyMessage = "No data yet.",
}: ProgressBarListProps) {
  return (
    <Card>
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-muted-foreground text-sm font-medium">{title}</h3>
        {onViewAll ? (
          <button
            className="text-muted-foreground hover:text-foreground flex items-center gap-1 text-xs font-medium transition-colors"
            onClick={onViewAll}
            type="button"
          >
            {viewAllLabel}
            <ArrowUpRight className="h-3 w-3" />
          </button>
        ) : null}
      </div>

      {totalValue ? (
        <div className="text-foreground text-2xl font-bold tracking-tight tabular-nums">
          {totalValue}
        </div>
      ) : null}

      {trend ? (
        <div className="mt-0.5 flex items-center gap-1.5">
          <span className="flex items-center gap-0.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
            <TrendingUp className="h-3 w-3" />
            {trend}
          </span>
          {trendLabel ? (
            <span className="text-muted-foreground text-xs">{trendLabel}</span>
          ) : null}
        </div>
      ) : null}

      <div className={cn("space-y-4", (totalValue || trend) && "mt-5")}>
        {items.length === 0 ? (
          <p className="text-muted-foreground text-sm">{emptyMessage}</p>
        ) : (
          items.map((item) => {
            const renderIcon = () => {
              if (typeof item.icon === "string") {
                return <span className="text-base">{item.icon}</span>;
              }
              if (item.icon) {
                return <item.icon className="text-muted-foreground h-4 w-4" />;
              }
              return null;
            };
            return (
              <div className="space-y-2" key={item.name}>
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    {renderIcon()}
                    <span className="text-foreground font-medium">
                      {item.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 tabular-nums">
                    <span className="text-muted-foreground">
                      {formatValue(item.value)}
                    </span>
                    <span className="text-muted-foreground/60 text-xs">
                      ({item.percent}%)
                    </span>
                  </div>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all",
                      item.color
                    )}
                    style={{ width: `${item.percent}%` }}
                  />
                </div>
              </div>
            );
          })
        )}
      </div>
    </Card>
  );
}
