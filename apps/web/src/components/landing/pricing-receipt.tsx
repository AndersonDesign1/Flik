import { FIXED_FEE, usd } from "@/components/landing/goods";
import { levelAfter, monthOf } from "@/components/landing/pricing-levels";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";
import styles from "./pricing.module.css";

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt>{label}</dt>
      <dd className="whitespace-nowrap">{value}</dd>
    </div>
  );
}

/** How far this month is from the next, lower fee. */
export function verdict(price: number, count: number) {
  const { level, sales } = monthOf(price, count);
  const next = levelAfter(level);
  return next
    ? `Sell ${usd(next.from - sales, true)} more a month and Flik takes ${next.percent}%.`
    : "This is the lowest fee.";
}

export function PricingReceipt({
  count,
  dollars,
  onCount,
  onDollars,
}: {
  count: number;
  dollars: number;
  onCount: (value: number) => void;
  onDollars: (value: number) => void;
}) {
  const { fee, keep, level, sales } = monthOf(dollars * 100, count);
  return (
    <div className={styles.receipt}>
      <div className={cn(styles.paper, "font-mono tabular-nums")}>
        <h3 className="font-display text-title-1 whitespace-nowrap">
          A steady month
        </h3>
        <div className={styles.columns}>
          <div className="text-body-sm flex flex-col gap-2">
            <Slider
              className={styles.range}
              label="Your price"
              max={200}
              min={5}
              onChange={onDollars}
              text={`$${dollars}`}
              value={dollars}
            />
            <Slider
              className={styles.range}
              label="Sales a month"
              max={300}
              min={1}
              onChange={onCount}
              text={String(count)}
              value={count}
            />
          </div>
          <div className={styles.sum}>
            <dl className="text-body-sm flex flex-col gap-1">
              <Row label="Sales" value={usd(sales)} />
              <Row
                label={`${level.percent}% + ${usd(FIXED_FEE)} each`}
                value={usd(-fee)}
              />
              <Row label="Monthly fee" value={usd(0)} />
            </dl>
            <p className="text-label mt-4 text-center font-semibold">
              You keep
            </p>
            <p className={styles.keep}>{usd(keep)}</p>
            <p className="text-label flex min-h-12 items-center justify-center text-center font-sans text-balance">
              {verdict(dollars * 100, count)}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
