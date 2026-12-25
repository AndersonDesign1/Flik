"use client";

import Link from "next/link";
import { useRef } from "react";
import { usd } from "@/components/landing/goods";
import type { PlanId } from "@/components/landing/pricing-plans";
import { monthOn, PLAN_IDS, PLANS } from "@/components/landing/pricing-plans";
import { Prop } from "@/components/landing/prop";
import scene from "@/components/landing/scene.module.css";
import { ease, useSteps } from "@/components/landing/scroll";
import { Stops } from "@/components/landing/stops";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import styles from "./pricing.module.css";

const CAKES = { business: 3, pro: 5, starter: 7 } as const satisfies Record<
  PlanId,
  number
>;

/** What the plan's own details are worked out on. */
const SAMPLE = 2900;

const PRICE: Record<PlanId, string> = {
  business: "$79 a month",
  pro: "$29 a month, and the first month is free",
  starter: "$0 a month",
};

/**
 * How far out the slice is, and which cake is on the stand, at `at`. The knife
 * only changes while the cake is whole, so nobody sees it swap.
 */
function cut(at: number) {
  const step = Math.min(PLAN_IDS.length - 2, Math.floor(at));
  const u = at - step;
  return {
    out: 1 - ease(u, 0.04, 0.34) + ease(u, 0.44, 0.8),
    shown: u < 0.39 ? step : step + 1,
    // The words change with it, one after the other.
    words: 1 - ease(u, 0.1, 0.3) + ease(u, 0.6, 0.9),
  };
}

const show = (item: Element, seen: boolean, opacity = 1) => {
  if (item instanceof HTMLElement) {
    item.style.opacity = seen ? opacity.toFixed(3) : "0";
    item.style.visibility = seen ? "visible" : "hidden";
  }
};

/** Flik's share of a sale, as a slice of cake. Each plan cuts a thinner one. */
export function CakeCut() {
  const track = useRef<HTMLElement>(null);
  const cakes = useRef<HTMLDivElement>(null);
  const shares = useRef<HTMLDivElement>(null);
  const plans = useRef<HTMLUListElement>(null);

  useSteps(
    track,
    2,
    (at) => {
      const { out, shown, words } = cut(at);
      for (const [index, cake] of [
        ...(cakes.current?.children ?? []),
      ].entries()) {
        show(cake, index === shown);
        const slice = cake.lastElementChild;
        if (slice instanceof HTMLElement) {
          slice.style.transform = `translate3d(${(out * -7).toFixed(2)}%, ${(out * 21).toFixed(2)}%, 0)`;
        }
      }
      for (const list of [shares.current, plans.current]) {
        for (const [index, item] of [...(list?.children ?? [])].entries()) {
          show(item, index === shown, words);
        }
      }
    },
    0.42
  );

  return (
    <section
      aria-labelledby="pricing-title"
      className={cn(styles.track, "bg-tint-sun text-tint-foreground -mt-16")}
      ref={track}
    >
      <Stops steps={2} />
      <div className={cn(styles.stage, "bg-tint-sun")} data-screen>
        <div className={styles.words}>
          <h1
            className={cn(scene.giant, styles.title, "font-display")}
            id="pricing-title"
          >
            <span>Just</span>
            <span>a slice</span>
          </h1>
        </div>
        <div
          aria-hidden
          className={cn(scene.giant, styles.share, "font-display")}
          ref={shares}
        >
          {PLAN_IDS.map((id, index) => (
            <span
              key={id}
              style={index ? { opacity: 0, visibility: "hidden" } : undefined}
            >
              {PLANS[id].percent}%
            </span>
          ))}
        </div>
        <div aria-hidden className={styles.cake} ref={cakes}>
          {PLAN_IDS.map((id, index) => (
            <div
              className={styles.layer}
              key={id}
              style={index ? { opacity: 0, visibility: "hidden" } : undefined}
            >
              <Prop
                name={`cake-${CAKES[id]}`}
                preload
                sizes="(min-width: 1024px) 50vw, 84vw"
              />
              <div className={styles.layer} style={{ position: "absolute" }}>
                <Prop
                  name={`slice-${CAKES[id]}`}
                  preload
                  sizes="(min-width: 1024px) 50vw, 84vw"
                />
              </div>
            </div>
          ))}
        </div>
        <ul className={styles.plans} ref={plans}>
          {PLAN_IDS.map((id, index) => {
            const { action, name, payouts, percent } = PLANS[id];
            const { keep } = monthOn(id, SAMPLE, 1);
            return (
              <li
                className={styles.plan}
                key={id}
                style={index ? { opacity: 0, visibility: "hidden" } : undefined}
              >
                <div className="flex flex-col gap-1 lg:gap-3">
                  <h2 className="font-display text-title-1 lg:text-display-md">
                    {name}
                  </h2>
                  <p className="text-body-sm lg:text-body-lg text-pretty tabular-nums">
                    {PRICE[id]}. Flik takes {percent}% of each sale, so a $29
                    one leaves you {usd(keep + PLANS[id].monthly)}.
                  </p>
                  <p className="text-body-sm text-pretty max-sm:sr-only">
                    {payouts}
                  </p>
                </div>
                <Button asChild size="lg">
                  <Link href="/signup">{action}</Link>
                </Button>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
