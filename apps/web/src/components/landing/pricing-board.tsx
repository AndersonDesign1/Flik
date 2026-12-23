"use client";

import gsap from "gsap";
import { useEffect, useRef, useState } from "react";
import { usd } from "@/components/landing/goods";
import { usePlayOnce } from "@/components/landing/motion";
import type { PlanId } from "@/components/landing/pricing-plans";
import {
  bestPlans,
  monthOn,
  PLAN_IDS,
  PLANS,
} from "@/components/landing/pricing-plans";
import { PricingReceipt, verdict } from "@/components/landing/pricing-receipt";
import { PricingTag } from "@/components/landing/pricing-tag";
import styles from "./pricing.module.css";

/** Long enough that dragging a slider speaks once, when it stops. */
const SPEAK_AFTER = 700;

/** One small swing as the tags come into view, ending where they began. */
const swing = (scope: HTMLElement) =>
  gsap.timeline().to(scope.querySelectorAll("[data-tag]"), {
    keyframes: { rotation: [0, 3, -1.4, 0], easeEach: "sine.inOut" },
    duration: 1.1,
    ease: "none",
    stagger: 0.07,
  });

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

  usePlayOnce(tags, swing, 0.25);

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
