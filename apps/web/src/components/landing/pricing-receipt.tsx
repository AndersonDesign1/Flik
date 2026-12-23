import Link from "next/link";
import { useId } from "react";
import { usd } from "@/components/landing/goods";
import type { PlanId } from "@/components/landing/pricing-plans";
import {
  bestPlans,
  monthOn,
  PLAN_IDS,
  PLANS,
} from "@/components/landing/pricing-plans";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import styles from "./pricing.module.css";

function Slider({
  label,
  max,
  min,
  onChange,
  text,
  value,
}: {
  label: string;
  max: number;
  min: number;
  onChange: (value: number) => void;
  text: string;
  value: number;
}) {
  const id = useId();
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <Label htmlFor={id}>{label}</Label>
        <span aria-hidden className="font-semibold tabular-nums">
          {text}
        </span>
      </div>
      <input
        aria-valuetext={text}
        className={styles.range}
        id={id}
        max={max}
        min={min}
        onChange={(event) => onChange(event.target.valueAsNumber)}
        style={
          {
            "--fill": `${((value - min) / (max - min)) * 100}%`,
          } as React.CSSProperties
        }
        type="range"
        value={value}
      />
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt>{label}</dt>
      <dd className="whitespace-nowrap">{value}</dd>
    </div>
  );
}

/** What the receipt says about the best plan, next to the one it shows. */
export function verdict(shown: PlanId, price: number, count: number) {
  const best = bestPlans(price, count);
  const [top] = best;
  if (!top) {
    return "";
  }
  if (best.includes(shown)) {
    const names = best.map((id) => PLANS[id].name).join(" and ");
    return best.length > 1
      ? `${names} keep you the same here.`
      : `${names} keeps you the most here.`;
  }
  const more =
    monthOn(top, price, count).keep - monthOn(shown, price, count).keep;
  return `${PLANS[top].name} would keep you ${usd(more)} more.`;
}

export function PricingReceipt({
  count,
  dollars,
  onCount,
  onDollars,
  shown,
}: {
  count: number;
  dollars: number;
  onCount: (value: number) => void;
  onDollars: (value: number) => void;
  shown: PlanId;
}) {
  const plan = PLANS[shown];
  const month = monthOn(shown, dollars * 100, count);
  return (
    <div className={styles.receipt}>
      <div className={cn(styles.paper, "font-mono tabular-nums")}>
        <h3 className="font-display text-title-1 whitespace-nowrap">
          A month on {plan.name}
        </h3>
        <div className={styles.columns}>
          <div className="text-body-sm flex flex-col gap-2">
            <Slider
              label="Your price"
              max={200}
              min={5}
              onChange={onDollars}
              text={`$${dollars}`}
              value={dollars}
            />
            <Slider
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
              <Row label="Sales" value={usd(month.sales)} />
              <Row
                label={`Flik fee, ${plan.percent}%`}
                value={usd(-month.fee)}
              />
              <Row
                label={`${plan.name} plan`}
                value={plan.monthly ? usd(-plan.monthly) : usd(0)}
              />
            </dl>
            <p className="text-label mt-4 text-center font-semibold">
              You keep
            </p>
            <p className={styles.keep}>{usd(month.keep)}</p>
            <p className="text-label flex min-h-12 items-center justify-center text-center font-sans text-balance">
              {verdict(shown, dollars * 100, count)}
            </p>
          </div>
        </div>
        {/* Small tags have no room for this, so the chosen plan's prints here.
            All three share one cell, so switching never moves the page. */}
        <div className="mt-3 grid font-sans md:hidden">
          {PLAN_IDS.map((id) => (
            <div
              className={cn(
                "col-start-1 row-start-1 flex flex-col gap-4",
                id !== shown && "invisible"
              )}
              data-plan-more
              key={id}
            >
              <ul className="text-body-sm flex flex-col gap-1.5">
                <li className="tabular-nums">{PLANS[id].payouts}</li>
                {PLANS[id].extras.map((extra) => (
                  <li className="tabular-nums" key={extra}>
                    {extra}
                  </li>
                ))}
              </ul>
              <Button asChild className="mt-auto h-11 w-full">
                <Link href="/signup">{PLANS[id].action}</Link>
              </Button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
