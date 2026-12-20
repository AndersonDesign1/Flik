"use client";

import { CaretDownIcon as ChevronDown } from "@phosphor-icons/react/ssr";
import { OverviewChart } from "@/components/dashboard/overview-chart";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { ChartPoint } from "@/lib/data";

interface RevenueChartCardProps {
  series: ChartPoint[];
  totalRevenue: string;
}

export function RevenueChartCard({
  totalRevenue,
  series,
}: RevenueChartCardProps) {
  return (
    <Card className="lg:col-span-2">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="text-muted-foreground text-sm font-medium">
            Total Revenue
          </h3>
          <div className="text-foreground mt-1 text-2xl font-bold tracking-tight tabular-nums">
            {totalRevenue}
          </div>
        </div>
        <Button className="h-8 gap-1.5 text-xs" size="sm" variant="outline">
          Yearly
          <ChevronDown className="h-3 w-3" />
        </Button>
      </div>
      <OverviewChart data={series} />
    </Card>
  );
}
