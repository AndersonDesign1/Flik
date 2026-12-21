"use client";

import { TrendDownIcon as TrendingDown } from "@phosphor-icons/react/ssr";
import { useState } from "react";
import { AnalyticsChart } from "@/components/dashboard/analytics/analytics-chart";
import { LeadsByStatusCard } from "@/components/dashboard/analytics/leads-by-status-card";
import type { PageData } from "@/components/dashboard/analytics/page-detail";
import { PageDetail } from "@/components/dashboard/analytics/page-detail";
import { TopPagesTable } from "@/components/dashboard/analytics/top-pages-table";
import { TrafficSourcesCard } from "@/components/dashboard/analytics/traffic-sources-card";
import { WebVisitsCard } from "@/components/dashboard/analytics/web-visits-card";
import { MetricCard } from "@/components/shared/metric-card";
import { Card } from "@/components/ui/card";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import type { AnalyticsData } from "@/lib/data";

interface AnalyticsContentProps {
  data: AnalyticsData;
}

export function AnalyticsContent({ data }: AnalyticsContentProps) {
  const [selectedPage, setSelectedPage] = useState<PageData | null>(null);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {data.metrics.map((item) => (
          <MetricCard key={item.title} {...item} />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-muted-foreground text-sm font-medium">
                Sales Revenue
              </h3>
              <div className="text-foreground mt-1 text-2xl font-bold tracking-tight tabular-nums">
                {data.salesRevenue}
              </div>
              {data.salesRevenueTrend ? (
                <div className="mt-0.5 flex items-center gap-1.5">
                  <span className="flex items-center gap-0.5 text-xs font-medium text-red-500">
                    <TrendingDown className="h-3 w-3" />
                    {data.salesRevenueTrend}
                  </span>
                  {data.salesRevenueTrendLabel ? (
                    <span className="text-muted-foreground text-xs">
                      {data.salesRevenueTrendLabel}
                    </span>
                  ) : null}
                </div>
              ) : null}
            </div>
            <div className="flex items-center gap-2">
              {data.growth3m ? (
                <div className="border-border/40 bg-surface-2 rounded-lg border px-3 py-1.5">
                  <span className="text-muted-foreground text-xs">
                    3m growth
                  </span>
                  <div className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                    {data.growth3m}
                  </div>
                </div>
              ) : null}
              {data.growth6m ? (
                <div className="border-border/40 bg-surface-2 rounded-lg border px-3 py-1.5">
                  <span className="text-muted-foreground text-xs">
                    6m growth
                  </span>
                  <div className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                    {data.growth6m}
                  </div>
                </div>
              ) : null}
            </div>
          </div>
          <AnalyticsChart data={data.salesSeries} />
        </Card>

        <TrafficSourcesCard
          sources={data.trafficSources}
          totalValue={data.trafficTotalValue}
          trend={data.trafficTrend}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <LeadsByStatusCard
          leads={data.leads}
          totalInPipeline={data.totalLeadsInPipeline ?? 0}
        />
        <WebVisitsCard
          pageViews={data.webVisits?.pageViews ?? "0"}
          totalVisits={data.webVisits?.totalVisits ?? "0"}
          trend={data.webVisits?.trend}
          trendLabel={data.webVisits?.trendLabel}
          uniqueVisitors={data.webVisits?.uniqueVisitors ?? "0"}
        />
      </div>

      <TopPagesTable
        onRowClick={setSelectedPage}
        pages={data.topPages as PageData[]}
      />

      <Sheet
        onOpenChange={(open) => !open && setSelectedPage(null)}
        open={!!selectedPage}
      >
        <SheetContent
          className="w-full overflow-y-auto sm:max-w-lg"
          srTitle="Page details"
        >
          {selectedPage ? <PageDetail page={selectedPage} /> : null}
        </SheetContent>
      </Sheet>
    </div>
  );
}
