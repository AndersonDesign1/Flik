import { CheckIcon as Check } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { usd } from "@/components/landing/goods";
import type { PlanId } from "@/components/landing/pricing-plans";
import { PLANS } from "@/components/landing/pricing-plans";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import styles from "./pricing.module.css";

/** One plan's price tag, hung from the rail. */
export function PricingTag({
  best,
  id,
  onPick,
  shown,
}: {
  /** It keeps the most at the price and sales on the receipt. */
  best: boolean;
  id: PlanId;
  onPick: () => void;
  /** Its month is the one printed on the receipt. */
  shown: boolean;
}) {
  const plan = PLANS[id];
  return (
    <li className={cn(styles.tag, styles[id])} data-best={best || undefined}>
      <article className={styles.ticket}>
        <h3 className="font-display text-title-2 md:text-display-md">
          {plan.name}
        </h3>
        <p className={cn(styles.price, "font-display tabular-nums")}>
          {usd(plan.monthly, true)}
        </p>
        <div className="flex flex-1 flex-col gap-2 md:gap-1 md:pb-4">
          <p className="text-caption md:text-body font-semibold text-pretty tabular-nums md:font-semibold">
            <span className="md:block">
              {plan.monthly ? "a month and " : ""}
              {plan.percent}% per sale.
            </span>{" "}
            <span className="max-md:sr-only md:block">{plan.payouts}</span>
          </p>
          <p
            className={cn(
              styles.most,
              "text-caption md:text-label flex min-h-8 items-center font-semibold",
              !best && "invisible"
            )}
          >
            <span className="md:hidden">Keeps most</span>
            <span className="max-md:hidden">Keeps you the most</span>
          </p>
          <ul className="text-body-sm flex flex-col gap-1.5 max-md:hidden">
            {plan.extras.map((extra) => (
              <li className="tabular-nums" key={extra}>
                {extra}
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col gap-2 max-md:static">
          <Button
            aria-pressed={shown}
            className="max-md:absolute max-md:inset-0 max-md:h-full max-md:items-start max-md:justify-end md:h-11"
            onClick={onPick}
            variant={shown ? "secondary" : "outline"}
          >
            {shown ? <Check aria-hidden className="max-md:m-2" /> : null}
            <span className="max-md:sr-only">
              {shown ? "On the receipt" : "See a month"}
              <span className="sr-only">: {plan.name}</span>
            </span>
          </Button>
          <Button asChild className="h-11 max-md:hidden">
            <Link href="/signup">{plan.action}</Link>
          </Button>
        </div>
      </article>
    </li>
  );
}
