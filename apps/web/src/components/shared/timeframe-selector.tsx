"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type TimeframeOption = "24h" | "7d" | "30d" | "90d" | "12m" | "ytd";

interface TimeframeSelectorProps {
  className?: string;
  onChange: (value: TimeframeOption) => void;
  options?: TimeframeOption[];
  value: TimeframeOption;
}

const TIMEFRAME_LABELS: Record<TimeframeOption, string> = {
  "24h": "24h",
  "7d": "7d",
  "30d": "30d",
  "90d": "90d",
  "12m": "12m",
  ytd: "YTD",
};

export function TimeframeSelector({
  value,
  onChange,
  options = ["7d", "30d", "90d", "12m"],
  className,
}: TimeframeSelectorProps) {
  return (
    <div
      className={cn(
        "bg-muted/50 inline-flex items-center gap-0.5 rounded-lg p-0.5",
        className
      )}
    >
      {options.map((option) => (
        <Button
          className={cn(
            "h-6 rounded-md px-2 text-xs font-medium transition-[background-color,color,box-shadow]",
            value === option
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground bg-transparent"
          )}
          key={option}
          onClick={() => onChange(option)}
          size="sm"
          variant="ghost"
        >
          {TIMEFRAME_LABELS[option]}
        </Button>
      ))}
    </div>
  );
}

// Hook for easy usage
export function useTimeframe(defaultValue: TimeframeOption = "30d") {
  const [timeframe, setTimeframe] = useState<TimeframeOption>(defaultValue);
  return { timeframe, setTimeframe };
}
