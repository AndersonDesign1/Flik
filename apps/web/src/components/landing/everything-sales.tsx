"use client";

import { useRef, useState } from "react";
import { Roll } from "@/components/landing/everything-roll";
import { usd } from "@/components/landing/goods";
import { Prop } from "@/components/landing/prop";
import type { PropName } from "@/components/landing/prop-sizes";
import { ease, useDrift } from "@/components/landing/scroll";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { cn } from "@/lib/utils";
import styles from "./everything.module.css";
import scene from "./scene.module.css";
import screen from "./screen.module.css";

type Period = "month" | "week";

/** Sample sales, fewest in a week first, so the stairs climb to the best. */
const SOLD: {
  id: PropName;
  month: number;
  name: string;
  price: number;
  week: number;
}[] = [
  { id: "candle", month: 17, name: "Low tide candle", price: 1800, week: 4 },
  { id: "cap", month: 21, name: "Star cap", price: 2600, week: 6 },
  { id: "tote", month: 52, name: "Bloom tote", price: 2200, week: 9 },
  { id: "puzzle", month: 38, name: "Hills puzzle", price: 2900, week: 14 },
];

const sum = (period: Period) =>
  SOLD.reduce((all, good) => all + good[period] * good.price, 0);

const best = (period: Period) =>
  SOLD.reduce((top, good) => (good[period] > top[period] ? good : top));

/**
 * Products stand on steps as high as what they sold. The steps grow out of the
 * cabinet as you scroll to them and are at full height once they're in view.
 */
export function BestSellers() {
  const scope = useRef<HTMLDivElement>(null);
  const stairs = useRef<HTMLOListElement>(null);
  const [period, setPeriod] = useState<Period>("week");
  const [say, setSay] = useState("");
  const top = best(period);

  useDrift(scope, (at) => {
    for (const [place, step] of [
      ...(stairs.current?.children ?? []),
    ].entries()) {
      const up = ease(at, 0.04 + place * 0.03, 0.27 + place * 0.03);
      (step as HTMLElement).style.transform =
        up < 1 ? `translate3d(0, ${(1 - up) * 45}%, 0)` : "none";
    }
  });

  return (
    <div
      className={cn(
        screen.screen,
        scene.over,
        styles.sales,
        "bg-tint-violet text-tint-foreground"
      )}
      data-screen
      ref={scope}
    >
      <div className={styles.count}>
        <h3 className="font-display text-display-md lg:text-display-xl text-balance">
          See what sells best
        </h3>
        <p className="text-body-sm lg:text-body mt-1.5 max-w-72">
          Sales, customers and top products, all in one place.
        </p>
        <div className={styles.total}>
          <p>
            <Roll
              className="font-display text-display-xl xl:text-display-2xl block"
              value={usd(sum(period), true)}
            />
            <span className="text-body-sm">in a sample {period}</span>
          </p>
          <SegmentedControl
            className="self-end lg:self-start"
            label="Period"
            onChange={(next) => {
              setPeriod(next);
              setSay(
                `${usd(sum(next), true)} in a sample ${next}. Best seller: ${best(next).name}, ${best(next)[next]} sold.`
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
      <ol className={styles.stairs} ref={stairs}>
        {SOLD.map((good) => (
          <li key={good.id}>
            <div
              className={styles.step}
              data-best={good === top || undefined}
              style={
                {
                  "--share": good[period] / top[period],
                } as React.CSSProperties
              }
            >
              <Prop
                alt={good.name}
                name={good.id}
                sizes="(min-width: 1024px) 360px, 200px"
              />
              <p className="text-body-sm">
                <Roll
                  className="font-display text-title-1 lg:text-display-md block"
                  value={String(good[period])}
                />
                sold
              </p>
            </div>
          </li>
        ))}
      </ol>
      <p className="sr-only" role="status">
        {say}
      </p>
    </div>
  );
}
