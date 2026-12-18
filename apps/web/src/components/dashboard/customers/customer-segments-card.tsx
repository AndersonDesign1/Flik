"use client";

import type { ProgressBarItem } from "@/components/shared/progress-bar-list";
import { ProgressBarList } from "@/components/shared/progress-bar-list";

interface CustomerSegment {
  color: string;
  name: string;
  percent: number;
  value: number;
}

interface CustomerSegmentsCardProps {
  segments: CustomerSegment[];
  totalValue?: string;
  trend?: string;
}

export function CustomerSegmentsCard({
  segments,
  totalValue,
  trend,
}: CustomerSegmentsCardProps) {
  const items: ProgressBarItem[] = segments.map((segment) => ({
    name: segment.name,
    value: segment.value,
    percent: segment.percent,
    color: segment.color,
  }));

  return (
    <ProgressBarList
      items={items}
      onViewAll={() => {
        // TODO: Implement view all customer segments
      }}
      title="Customer Segments"
      totalValue={totalValue}
      trend={trend}
      trendLabel="last month"
    />
  );
}
