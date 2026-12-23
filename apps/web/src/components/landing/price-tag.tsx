import type { GoodId } from "@/components/landing/goods";
import { GOODS, keepOf, usd } from "@/components/landing/goods";
import { cn } from "@/lib/utils";

/** The label under a product on a shelf: its name, its price, what you keep. */
export function PriceTag({
  className,
  id,
}: {
  className?: string;
  id: GoodId;
}) {
  const { name, price } = GOODS[id];
  return (
    <div
      className={cn(
        "bg-card text-foreground flex flex-col gap-0.5 rounded-md px-3 py-2 shadow-md",
        className
      )}
    >
      <p className="text-label flex justify-between gap-3">
        <span className="truncate">{name}</span>
        <b className="font-semibold tabular-nums">{usd(price, true)}</b>
      </p>
      <p className="text-caption text-muted-foreground flex justify-between gap-3">
        <span>You keep</span>
        <span className="tabular-nums">{usd(keepOf(price))}</span>
      </p>
    </div>
  );
}
