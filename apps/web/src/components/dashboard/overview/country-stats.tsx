"use client";

import type { ProgressBarItem } from "@/components/shared/progress-bar-list";
import { ProgressBarList } from "@/components/shared/progress-bar-list";

interface CountryData {
  color: string;
  flag: string;
  name: string;
  percent: number;
  value: number;
}

interface CountryStatsProps {
  countries: CountryData[];
  totalValue?: string;
  trend?: string;
}

export function CountryStats({
  countries,
  totalValue,
  trend,
}: CountryStatsProps) {
  const items: ProgressBarItem[] = countries.map((country) => ({
    name: country.name,
    value: country.value,
    percent: country.percent,
    color: country.color,
    icon: country.flag,
  }));

  return (
    <ProgressBarList
      items={items}
      onViewAll={() => {
        // TODO: Implement view all countries
      }}
      title="Country"
      totalValue={totalValue}
      trend={trend}
      trendLabel="last month"
    />
  );
}
