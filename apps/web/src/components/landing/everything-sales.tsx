"use client";

import { useRef, useState } from "react";
import { Compartment, Standing } from "@/components/landing/everything-parts";
import { Roll } from "@/components/landing/everything-roll";
import { useTurn } from "@/components/landing/everything-turn";
import type { GoodId } from "@/components/landing/goods";
import { GOODS, usd } from "@/components/landing/goods";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { cn } from "@/lib/utils";
import styles from "./everything.module.css";

type Period = "month" | "week";

/** Sample sales, most in a week first. */
const SOLD: { id: GoodId; month: number; week: number }[] = [
  { id: "box", month: 38, week: 14 },
  { id: "cass", month: 52, week: 9 },
  { id: "font", month: 21, week: 6 },
  { id: "can", month: 17, week: 4 },
];

const sum = (period: Period) =>
  SOLD.reduce((all, good) => all + good[period] * GOODS[good.id].price, 0);

const best = (period: Period) =>
  SOLD.reduce((top, good) => (good[period] > top[period] ? good : top));

/** Products stand on steps as high as what they sold. */
export function BestSellers() {
  const scope = useRef<HTMLElement>(null);
  const [period, setPeriod] = useState<Period>("week");
  const [say, setSay] = useState("");
  const take = useTurn(scope, {
    before: () => setPeriod("month"),
    play: () => setPeriod("week"),
  });
  const top = best(period);

  return (
    <Compartment
      area="sales"
      className="bg-tint-blue flex flex-col"
      ref={scope}
    >
      <div className={styles.salesHead}>
        <h3 className="font-display text-title-1 lg:text-display-md">
          See what sells best
        </h3>
        <p className="text-body-sm lg:text-body mt-1.5">
          Sales, customers and top products, all in one place.
        </p>
        <div className="mt-4 flex items-center justify-between gap-4">
          <p className="flex flex-wrap items-baseline gap-x-2">
            <Roll
              className="font-display text-display-md lg:text-display-lg"
              value={usd(sum(period), true)}
            />
            <span className="text-body-sm">in a sample {period}</span>
          </p>
          <SegmentedControl
            className="shrink-0"
            label="Period"
            onChange={(next) => {
              take();
              setPeriod(next);
              setSay(
                `${usd(sum(next), true)} in a sample ${next}. Best seller: ${GOODS[best(next).id].name}, ${best(next)[next]} sold.`
              );
            }}
            options={[
              { label: "Week", value: "week" },
              { label: "Month", value: "month" },
            ]}
            value={period}
          />
        </div>
      </div>
      <ol className={styles.steps}>
        {SOLD.map((good) => (
          <li
            className={styles.step}
            data-best={good === top || undefined}
            key={good.id}
            style={
              {
                "--share": good[period] / top[period],
              } as React.CSSProperties
            }
          >
            <Standing id={good.id} sizes="200px" />
            <p className="text-body-sm">
              <Roll
                className={cn(styles.count, "font-display text-title-1")}
                value={String(good[period])}
              />
              sold
            </p>
          </li>
        ))}
      </ol>
      <p className="sr-only" role="status">
        {say}
      </p>
    </Compartment>
  );
}
