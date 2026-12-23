"use client";

import { useRef, useState } from "react";
import { Compartment, Words } from "@/components/landing/everything-parts";
import { useTurn } from "@/components/landing/everything-turn";
import { GOODS, keepOf, usd } from "@/components/landing/goods";
import { SegmentedControl } from "@/components/ui/segmented-control";
import styles from "./everything.module.css";

const PLANS = {
  business: { days: 2, keep: usd(keepOf(GOODS.box.price, 0.03)) },
  pro: { days: 2, keep: usd(keepOf(GOODS.box.price, 0.05)) },
  starter: { days: 7, keep: usd(keepOf(GOODS.box.price)) },
} as const;

type Plan = keyof typeof PLANS;

const DAYS = ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"];

/** The longer the paper, the longer the wait for the money. */
export function Payout() {
  const scope = useRef<HTMLElement>(null);
  const [plan, setPlan] = useState<Plan>("starter");
  const take = useTurn(scope, {
    before: () => setPlan("pro"),
    play: () => setPlan("starter"),
  });
  const { days, keep } = PLANS[plan];
  const [used, setUsed] = useState(false);

  return (
    <Compartment
      area="payout"
      className="bg-shelf text-shelf-foreground flex flex-col"
      ref={scope}
    >
      <Words title="Paid to your bank">
        <span
          aria-live={used ? "polite" : "off"}
          className="text-shelf-muted block"
        >
          {plan === "starter"
            ? "A $29 sale on Saturday is paid out in 3–5 business days."
            : "A $29 sale on Saturday is paid out within 24 hours."}
        </span>
      </Words>
      <div aria-hidden className={styles.week}>
        <div className={styles.track}>
          <div
            className={styles.strip}
            style={{ transform: `translateX(${(days / 7 - 1) * 100}%)` }}
          >
            <b className="text-title-2 tabular-nums">{keep}</b>
          </div>
        </div>
        <ol className="text-body-sm">
          {DAYS.map((day, index) => (
            <li data-on={index < days || undefined} key={day}>
              {day}
            </li>
          ))}
        </ol>
      </div>
      <SegmentedControl
        className="mx-5 mb-5 self-start"
        label="Plan"
        onChange={(next) => {
          take();
          setUsed(true);
          setPlan(next);
        }}
        options={[
          { label: "Starter", value: "starter" },
          { label: "Pro", value: "pro" },
          { label: "Business", value: "business" },
        ]}
        value={plan}
      />
    </Compartment>
  );
}
