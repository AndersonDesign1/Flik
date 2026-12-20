import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import { MetricCard } from "@/components/shared/metric-card";

interface Metric {
  change?: string;
  changeType?: "positive" | "negative" | "neutral";
  icon?: PhosphorIcon;
  title: string;
  value: string | number;
}

interface StatsGridProps {
  metrics: Metric[];
}

export function StatsGrid({ metrics }: StatsGridProps) {
  return (
    <div className="grid w-full min-w-0 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {metrics.map((metric) => (
        <MetricCard
          change={metric.change}
          changeType={metric.changeType}
          icon={metric.icon}
          key={metric.title}
          title={metric.title}
          value={metric.value}
        />
      ))}
    </div>
  );
}
