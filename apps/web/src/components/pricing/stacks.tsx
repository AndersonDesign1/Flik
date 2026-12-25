"use client";

import { useState } from "react";
import { usd } from "@/components/landing/goods";
import type { PlanId } from "@/components/landing/pricing-plans";
import { PLAN_IDS, PLANS } from "@/components/landing/pricing-plans";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";
import screen from "../landing/screen.module.css";
import styles from "./pricing.module.css";

const MOST = 4000;

/** What a month costs on a plan, in cents, for this many dollars of sales. */
export const costOf = (id: PlanId, dollars: number) =>
  PLANS[id].monthly + dollars * PLANS[id].percent;

const TALLEST = Math.max(...PLAN_IDS.map((id) => costOf(id, MOST)));

/** The plans with the lowest cost. Two at a break-even. */
export function cheapest(dollars: number): PlanId[] {
  const least = Math.min(...PLAN_IDS.map((id) => costOf(id, dollars)));
  return PLAN_IDS.filter((id) => costOf(id, dollars) === least);
}

/** Drag your sales, and the shortest stack is the plan to pick. */
export function Stacks() {
  const [dollars, setDollars] = useState(2000);
  const best = cheapest(dollars);
  const sales = `$${dollars.toLocaleString("en-US")}`;

  return (
    <section
      aria-labelledby="stacks-title"
      className={cn(
        screen.screen,
        styles.table,
        "bg-tint-blue text-tint-foreground"
      )}
      data-screen
      id="which-plan"
    >
      <div className="flex flex-col gap-3 lg:gap-6">
        <h2
          className="font-display text-display-lg lg:text-display-2xl text-balance"
          id="stacks-title"
        >
          Pick the shortest stack
        </h2>
        <p className="text-body lg:text-body-lg text-pretty">
          Each one is what a month costs you: the plan, plus Flik’s share of
          your sales.
        </p>
        <Slider
          label="Your sales in a month"
          max={MOST}
          min={0}
          onChange={setDollars}
          step={50}
          text={sales}
          value={dollars}
        />
        <p aria-live="polite" className="text-title-3">
          At {sales}, {best.map((id) => PLANS[id].name).join(" and ")}{" "}
          {best.length > 1 ? "cost" : "costs"} you the least.
        </p>
      </div>
      <div className={styles.shelf}>
        <div aria-hidden className={styles.stacks}>
          {PLAN_IDS.map((id) => {
            const cost = costOf(id, dollars);
            // Always at least a thin layer, with room above for the sum.
            const empty = 100 - 4 - (cost / TALLEST) * 78;
            return (
              <div className={styles.stack} key={id}>
                <div className={styles.column}>
                  <div
                    className={styles.slider}
                    style={{ transform: `translateY(${empty.toFixed(2)}%)` }}
                  >
                    <div className={styles.slab} />
                    <div className={styles.icing} />
                  </div>
                </div>
                <div
                  className={styles.sum}
                  style={{ transform: `translateY(${empty.toFixed(2)}%)` }}
                >
                  <span className="font-display text-title-2 lg:text-display-md absolute inset-x-0 bottom-full pb-1 tabular-nums">
                    {usd(cost)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
        <ul className={styles.names}>
          {PLAN_IDS.map((id) => (
            <li className="flex flex-col items-center gap-1" key={id}>
              <span className="text-title-3 lg:text-title-2">
                {PLANS[id].name}
              </span>
              <span className="sr-only">
                {usd(costOf(id, dollars))} a month
              </span>
              <Badge
                className={cn(!best.includes(id) && "invisible")}
                variant="default"
              >
                Least
              </Badge>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
