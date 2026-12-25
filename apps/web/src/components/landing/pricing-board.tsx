"use client";

import { useEffect, useRef, useState } from "react";
import { usd } from "@/components/landing/goods";
import { PricingPlan } from "@/components/landing/pricing-plan";
import type { PlanId } from "@/components/landing/pricing-plans";
import {
  bestPlans,
  monthOn,
  PLAN_IDS,
  PLANS,
} from "@/components/landing/pricing-plans";
import { PricingReceipt, verdict } from "@/components/landing/pricing-receipt";
import { PricingTag } from "@/components/landing/pricing-tag";
import { useDrift } from "@/components/landing/scroll";
import { hang, swing } from "@/components/landing/swing";
import styles from "./pricing.module.css";

/** Long enough that dragging a slider speaks once, when it stops. */
const SPEAK_AFTER = 700;

export function PricingBoard() {
  const [dollars, setDollars] = useState(29);
  const [count, setCount] = useState(80);
  // Nothing picked means the receipt stays with whichever keeps the most.
  const [picked, setPicked] = useState<PlanId | null>(null);
  const [spoken, setSpoken] = useState("");
  const touched = useRef(false);
  const tags = useRef<HTMLUListElement>(null);
  const best = bestPlans(dollars * 100, count);
  const shown = picked ?? best.at(-1) ?? "starter";

  // Pushed along the rail by the scroll, one after the other, and hanging
  // straight again before they're halfway up the window.
  useDrift(tags, (at) => {
    for (const [place, tag] of [...(tags.current?.children ?? [])].entries()) {
      const from = 0.02 + place * 0.035;
      hang(tag, swing(at, from, from + 0.42, 7));
    }
  });

  useEffect(() => {
    if (!touched.current) {
      return;
    }
    const timer = setTimeout(() => {
      const { keep } = monthOn(shown, dollars * 100, count);
      setSpoken(
        `On ${PLANS[shown].name} you keep ${usd(keep)} a month. ${verdict(shown, dollars * 100, count)}`
      );
    }, SPEAK_AFTER);
    return () => clearTimeout(timer);
  }, [dollars, count, shown]);

  const change = <T,>(set: (value: T) => void, value: T) => {
    touched.current = true;
    set(value);
  };

  return (
    <div className={styles.hang}>
      <ul className={styles.tags} ref={tags}>
        {PLAN_IDS.map((id) => (
          <PricingTag
            best={best.includes(id)}
            id={id}
            key={id}
            onPick={() => change(setPicked, best.includes(id) ? null : id)}
            shown={id === shown}
          />
        ))}
      </ul>
      <PricingPlan shown={shown} />
      <PricingReceipt
        count={count}
        dollars={dollars}
        onCount={(value) => change(setCount, value)}
        onDollars={(value) => change(setDollars, value)}
        shown={shown}
      />
      <p aria-live="polite" className="sr-only">
        {spoken}
      </p>
    </div>
  );
}
