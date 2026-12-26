"use client";

import { useState } from "react";
import { FIXED_FEE, usd } from "@/components/landing/goods";
import {
  LEVELS,
  levelAfter,
  levelFor,
} from "@/components/landing/pricing-levels";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";
import screen from "../landing/screen.module.css";
import styles from "./pricing.module.css";

const MOST = 6000;
const TALLEST = Math.max(...LEVELS.map(({ percent }) => percent));

/** Drag your sales, and Flik's stack gets shorter. */
export function Levels() {
  const [dollars, setDollars] = useState(2000);
  const level = levelFor(dollars * 100);
  const next = levelAfter(level);
  const sales = `$${dollars.toLocaleString("en-US")}`;

  return (
    <section
      aria-labelledby="levels-title"
      className={cn(
        screen.screen,
        styles.table,
        "bg-tint-blue text-tint-foreground"
      )}
      data-screen
      id="levels"
    >
      <div className="flex flex-col gap-3 lg:gap-6">
        <h2
          className="font-display text-display-lg lg:text-display-2xl text-balance"
          id="levels-title"
        >
          The more you sell, the less we take
        </h2>
        <p className="text-body lg:text-body-lg text-pretty">
          Your fee follows your last 30 days of sales. It drops by itself, with
          nothing to upgrade.
        </p>
        <Slider
          label="Your sales in 30 days"
          max={MOST}
          min={0}
          onChange={setDollars}
          step={50}
          text={sales}
          value={dollars}
        />
        <p aria-live="polite" className="text-title-3 tabular-nums">
          At {sales}, Flik takes {level.percent}% + {usd(FIXED_FEE)} of each
          sale.{" "}
          {next
            ? `At ${usd(next.from, true)}, ${next.percent}%.`
            : "That’s the lowest fee."}
        </p>
      </div>
      <div className={styles.shelf}>
        <div aria-hidden className={styles.stacks}>
          {LEVELS.map(({ id, percent }) => {
            // Room is left above for the number.
            const empty = 100 - (percent / TALLEST) * 82;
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
                  <span className="font-display text-title-1 lg:text-display-lg absolute inset-x-0 bottom-full pb-1 tabular-nums">
                    {percent}%
                  </span>
                </div>
              </div>
            );
          })}
        </div>
        <ul className={styles.names}>
          {LEVELS.map(({ from, id, name, percent }) => (
            <li className="flex flex-col items-center gap-1" key={id}>
              <span className="text-title-3 lg:text-title-2">{name}</span>
              <span className="text-body-sm tabular-nums">
                <span className="sr-only">{percent}%, </span>
                From {usd(from, true)}
              </span>
              <Badge
                className={cn(id !== level.id && "invisible")}
                variant="default"
              >
                You
              </Badge>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
