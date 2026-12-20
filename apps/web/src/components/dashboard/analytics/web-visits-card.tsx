"use client";

import {
  GlobeIcon as Globe,
  TrendDownIcon as TrendingDown,
  UsersIcon as Users,
} from "@phosphor-icons/react/ssr";
import { Card } from "@/components/ui/card";

interface WebVisitsCardProps {
  pageViews: string;
  totalVisits: string;
  trend?: string;
  trendLabel?: string;
  uniqueVisitors: string;
}

export function WebVisitsCard({
  totalVisits,
  trend,
  trendLabel,
  uniqueVisitors,
  pageViews,
}: WebVisitsCardProps) {
  return (
    <Card>
      <h3 className="text-muted-foreground text-sm font-medium">Web visits</h3>
      <div className="text-foreground mt-2 text-3xl font-bold tracking-tight tabular-nums">
        {totalVisits}
      </div>
      {trend ? (
        <div className="mt-1 flex items-center gap-1.5">
          <span className="flex items-center gap-0.5 text-xs font-medium text-red-500">
            <TrendingDown className="h-3 w-3" />
            {trend}
          </span>
          {trendLabel ? (
            <span className="text-muted-foreground text-xs">{trendLabel}</span>
          ) : null}
        </div>
      ) : null}

      <div className="mt-6 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="text-muted-foreground h-4 w-4" />
            <span className="text-muted-foreground text-sm">
              Unique Visitors
            </span>
          </div>
          <span className="text-foreground text-sm font-semibold tabular-nums">
            {uniqueVisitors}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Globe className="text-muted-foreground h-4 w-4" />
            <span className="text-muted-foreground text-sm">Page views</span>
          </div>
          <span className="text-foreground text-sm font-semibold tabular-nums">
            {pageViews}
          </span>
        </div>
      </div>
    </Card>
  );
}
