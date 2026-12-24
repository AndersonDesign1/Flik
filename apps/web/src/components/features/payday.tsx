"use client";

import { useState } from "react";
import scene from "@/components/landing/scene.module.css";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { cn } from "@/lib/utils";
import styles from "./pieces.module.css";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun", "Mon"];

/** Which days a Monday sale can reach the bank on. */
const PLANS = {
  business: { fee: "3%", from: 1, label: "Business", to: 1 },
  pro: { fee: "5%", from: 1, label: "Pro", to: 1 },
  starter: { fee: "7%", from: 3, label: "Starter", to: 7 },
} as const;

type Plan = keyof typeof PLANS;

const OPTIONS = (["starter", "pro", "business"] as const).map((value) => ({
  label: PLANS[value].label,
  value,
}));

/** A sale on Monday, and the days its money can land. */
export function Payday() {
  const [plan, setPlan] = useState<Plan>("starter");
  const { fee, from, to } = PLANS[plan];
  return (
    <div className="flex flex-col items-start gap-6">
      <SegmentedControl<Plan>
        label="Plan"
        onChange={setPlan}
        options={OPTIONS}
        value={plan}
      />
      <ol aria-hidden className={styles.week}>
        {DAYS.map((day, index) => {
          const lands = index >= from && index <= to && day[0] !== "S";
          return (
            <li
              className={cn(
                "bg-background/45 text-title-3 rounded-xl p-3 transition-colors duration-300 lg:p-4",
                index === 0 && "bg-foreground text-background",
                lands && "bg-shelf text-shelf-foreground"
              )}
              // biome-ignore lint/suspicious/noArrayIndexKey: a fixed week
              key={index}
            >
              {day}
              <span className="text-caption block">
                {index === 0 ? "Sold" : null}
                {lands ? "In your bank" : null}
              </span>
            </li>
          );
        })}
      </ol>
      <div aria-live="polite" className="flex flex-col gap-4">
        <p className={cn(scene.giant, styles.when, "font-display")}>
          {plan === "starter" ? "3 to 5 business days" : "24 hours"}
        </p>
        <p className="text-body-lg text-pretty">
          Flik takes {fee} of each sale.
        </p>
      </div>
    </div>
  );
}
