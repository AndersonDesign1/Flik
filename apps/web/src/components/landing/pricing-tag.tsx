import { CheckIcon as Check } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { FIXED_FEE, GOODS, keepOf, usd } from "@/components/landing/goods";
import type { Level } from "@/components/landing/pricing-levels";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import styles from "./pricing.module.css";

const SAMPLE = GOODS.box.price;

/** One fee level's price tag, hung from the rail. */
export function PricingTag({
  level,
  onPick,
  shown,
}: {
  level: Level;
  onPick: () => void;
  /** The month on the receipt is on this level. */
  shown: boolean;
}) {
  const { from, id, name, percent } = level;
  const extras = [
    `A ${usd(SAMPLE, true)} sale leaves you ${usd(keepOf(SAMPLE, percent))}`,
    "Every feature included",
    "No monthly fee",
  ];
  return (
    <li className={cn(styles.tag, styles[id])} data-best={shown || undefined}>
      <article className={styles.ticket}>
        <h3 className="font-display text-title-3 md:text-display-md">{name}</h3>
        <p className={cn(styles.price, "font-display tabular-nums")}>
          {percent}%
        </p>
        <div className="flex flex-1 flex-col gap-2 md:gap-1 md:pb-4">
          <p className="text-caption md:text-body font-semibold text-pretty tabular-nums md:font-semibold">
            <span className="md:block">+ {usd(FIXED_FEE)} per sale.</span>{" "}
            <span className="md:block">
              {from
                ? `Once you sell ${usd(from, true)} in 30 days.`
                : "From your very first one."}
            </span>
          </p>
          <ul className="text-body-sm mt-2 flex flex-col gap-1.5 max-md:hidden">
            {extras.map((extra) => (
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
              <span className="sr-only">: {name}</span>
            </span>
          </Button>
          <Button asChild className="h-11 max-md:hidden">
            <Link href="/signup">Start free</Link>
          </Button>
        </div>
      </article>
    </li>
  );
}
