import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

interface MetricCardProps {
  change?: string;
  changeType?: "positive" | "negative" | "neutral";
  className?: string;
  icon?: PhosphorIcon;
  primary?: boolean;
  subtext?: string;
  title: string;
  trend?: string;
  trendUp?: boolean;
  value: string | number;
}

export function MetricCard({
  title,
  value,
  change,
  changeType = "neutral",
  subtext,
  trend,
  trendUp,
  primary,
  icon: Icon,
  className,
}: MetricCardProps) {
  const displayChange = trend || change;
  const getDisplayChangeType = () => {
    if (trend) {
      return trendUp ? "positive" : "negative";
    }
    return changeType;
  };
  const displayChangeType = getDisplayChangeType();

  return (
    <div
      className={cn(
        "border-border bg-card hover:bg-primary-violet-50 min-w-0 rounded-xl border p-5 transition-colors",
        primary && "border-primary-violet/20 bg-primary-violet-50",
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <p className="text-muted-foreground truncate text-sm font-medium">
            {title}
          </p>
          <p className="text-foreground truncate text-2xl font-bold tabular-nums">
            {value}
          </p>
          {displayChange ? (
            <p
              className={cn(
                "text-sm",
                displayChangeType === "positive" && "text-accent-teal",
                displayChangeType === "negative" && "text-error-red",
                displayChangeType === "neutral" && "text-muted-foreground"
              )}
            >
              {displayChange}
            </p>
          ) : null}
          {subtext ? (
            <p className="text-muted-foreground/60 text-xs">{subtext}</p>
          ) : null}
        </div>
        {Icon ? (
          <div className="bg-muted flex size-10 items-center justify-center rounded-lg">
            <Icon className="text-muted-foreground size-5" />
          </div>
        ) : null}
      </div>
    </div>
  );
}
