"use client";

import { GlobeIcon as Globe } from "@phosphor-icons/react/ssr";
import type { ProgressBarItem } from "@/components/shared/progress-bar-list";
import { ProgressBarList } from "@/components/shared/progress-bar-list";

interface TrafficSource {
  color: string;
  name: string;
  percent: number;
  value: number;
}

interface TrafficSourcesCardProps {
  sources: TrafficSource[];
  totalValue?: string;
  trend?: string;
}

export function TrafficSourcesCard({
  sources,
  totalValue,
  trend,
}: TrafficSourcesCardProps) {
  const items: ProgressBarItem[] = sources.map((source) => ({
    name: source.name,
    value: source.value,
    percent: source.percent,
    color: source.color,
    icon: Globe,
  }));

  return (
    <ProgressBarList
      items={items}
      onViewAll={() => {
        // TODO: Implement view all traffic sources
      }}
      title="Traffic Sources"
      totalValue={totalValue}
      trend={trend}
      trendLabel="last month"
    />
  );
}
