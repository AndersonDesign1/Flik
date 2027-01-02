import { cn } from "@/lib/utils";

/**
 * A thin bar for a share of a whole: setup steps done, one product's part
 * of sales. Give it a `label` when nothing next to it says what it measures;
 * leave it out when the words beside it already do, and it is hidden from
 * screen readers.
 */
export function Progress({
  className,
  label,
  max = 100,
  size = "sm",
  tone = "brand",
  value,
}: {
  className?: string;
  label?: string;
  max?: number;
  size?: "sm" | "md";
  /** `brand` for progress toward a goal, `chart` for a share beside a chart. */
  tone?: "brand" | "chart";
  value: number;
}) {
  const share = max > 0 ? Math.min(Math.max(value / max, 0), 1) : 0;
  const track = cn(
    "bg-muted overflow-hidden rounded-full",
    size === "md" ? "h-1.5" : "h-1",
    className
  );
  const bar = (
    <div
      className={cn(
        "h-full origin-left rounded-full transition-transform duration-300 ease-out motion-reduce:transition-none",
        tone === "chart" ? "bg-chart-1" : "bg-brand"
      )}
      style={{ transform: `scaleX(${share})` }}
    />
  );

  if (!label) {
    return (
      <div aria-hidden className={track} data-slot="progress">
        {bar}
      </div>
    );
  }
  return (
    <div
      aria-label={label}
      aria-valuemax={100}
      aria-valuemin={0}
      aria-valuenow={Math.round(share * 100)}
      className={track}
      data-slot="progress"
      role="progressbar"
    >
      {bar}
    </div>
  );
}
