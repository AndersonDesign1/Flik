"use client";

import { TrendUpIcon as TrendingUp } from "@phosphor-icons/react/ssr";
import { Card } from "@/components/ui/card";

interface WeekData {
  amount: number;
  percent: number;
  week: string;
}

interface MonthlyEarningsCardProps {
  totalEarnings: string;
  trend?: string;
  trendLabel?: string;
  weeks: WeekData[];
}

export function MonthlyEarningsCard({
  totalEarnings,
  trend,
  trendLabel,
  weeks,
}: MonthlyEarningsCardProps) {
  return (
    <Card className="lg:col-span-2">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="text-muted-foreground text-sm font-medium">
            Monthly Earnings
          </h3>
          <div className="text-foreground mt-1 text-2xl font-bold tracking-tight tabular-nums">
            {totalEarnings}
          </div>
          {trend ? (
            <div className="mt-0.5 flex items-center gap-1.5">
              <span className="flex items-center gap-0.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                <TrendingUp className="h-3 w-3" />
                {trend}
              </span>
              {trendLabel ? (
                <span className="text-muted-foreground text-xs">
                  {trendLabel}
                </span>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      <div className="space-y-4">
        <h4 className="text-muted-foreground text-xs font-medium tracking-wider uppercase">
          Weekly Breakdown
        </h4>
        {weeks.length === 0 ? (
          <p className="text-muted-foreground text-sm">No earnings data yet.</p>
        ) : (
          weeks.map((week) => (
            <div className="flex items-center gap-4" key={week.week}>
              <span className="text-muted-foreground w-16 text-sm">
                {week.week}
              </span>
              <div className="flex-1">
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-emerald-400 transition-all"
                    style={{ width: `${week.percent}%` }}
                  />
                </div>
              </div>
              <span className="text-foreground w-20 text-right text-sm font-semibold tabular-nums">
                {"$"}
                {week.amount.toLocaleString()}
              </span>
            </div>
          ))
        )}
      </div>
    </Card>
  );
}
