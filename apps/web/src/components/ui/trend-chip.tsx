import {
  ArrowDownRightIcon as ArrowDown,
  ArrowUpRightIcon as ArrowUp,
} from "@phosphor-icons/react/ssr";
import { cn } from "@/lib/utils";

export interface Trend {
  /** The change as shown, one decimal, like "12.4%". */
  label: string;
  /** True when the number went up. */
  up: boolean;
}

/**
 * How a number moved against the period before. Up is green and down is
 * red; pass `downIsGood` for numbers like refunds, which flips the tone and
 * keeps the arrow. With no earlier figure it says so in plain words.
 */
export function TrendChip({
  className,
  comparison,
  downIsGood = false,
  trend,
}: {
  className?: string;
  comparison: string;
  downIsGood?: boolean;
  trend?: Trend;
}) {
  if (!trend) {
    return (
      <span
        className={cn("text-caption text-muted-foreground truncate", className)}
      >
        Nothing to compare yet
      </span>
    );
  }
  const good = trend.up !== downIsGood;
  const Arrow = trend.up ? ArrowUp : ArrowDown;
  return (
    <span className={cn("flex min-w-0 items-center gap-1.5", className)}>
      <span
        className={cn(
          "inline-flex h-5 shrink-0 items-center gap-0.5 rounded-sm px-1.5 text-xs font-medium tabular-nums",
          good
            ? "bg-success-subtle text-success"
            : "bg-danger-subtle text-danger"
        )}
      >
        <Arrow aria-hidden className="size-3" weight="bold" />
        <span className="sr-only">{trend.up ? "Up" : "Down"}</span>
        {trend.label}
      </span>
      <span className="text-caption text-muted-foreground truncate">
        {comparison}
      </span>
    </span>
  );
}
