"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { Roll } from "@/components/landing/everything-roll";
import type { GoodId } from "@/components/landing/goods";
import { GOODS, goodImage, usd } from "@/components/landing/goods";
import { ease, useDrift } from "@/components/landing/scroll";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { cn } from "@/lib/utils";
import styles from "./everything.module.css";
import screen from "./screen.module.css";

type Period = "month" | "week";

/** Sample sales, fewest in a week first, so the stairs climb to the best. */
const SOLD: { id: GoodId; month: number; week: number }[] = [
  { id: "can", month: 17, week: 4 },
  { id: "font", month: 21, week: 6 },
  { id: "cass", month: 52, week: 9 },
  { id: "box", month: 38, week: 14 },
];

const sum = (period: Period) =>
  SOLD.reduce((all, good) => all + good[period] * GOODS[good.id].price, 0);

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
        styles.sales,
        "bg-tint-blue text-tint-foreground"
      )}
      data-screen
      ref={scope}
    >
      <div className={styles.count}>
        <h3 className="font-display text-title-1 lg:text-display-md">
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
              <Image
                alt={GOODS[good.id].alt}
                className="select-none"
                draggable={false}
                height={900}
                sizes="(min-width: 1024px) 360px, 200px"
                src={goodImage(good.id)}
                width={900}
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
