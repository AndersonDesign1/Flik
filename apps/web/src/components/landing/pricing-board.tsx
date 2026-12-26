"use client";

import { useEffect, useRef, useState } from "react";
import { usd } from "@/components/landing/goods";
import { PricingIncluded } from "@/components/landing/pricing-included";
import type { Level } from "@/components/landing/pricing-levels";
import { LEVELS, monthOf } from "@/components/landing/pricing-levels";
import { PricingReceipt, verdict } from "@/components/landing/pricing-receipt";
import { PricingTag } from "@/components/landing/pricing-tag";
import { useDrift } from "@/components/landing/scroll";
import { hang, swing } from "@/components/landing/swing";
import styles from "./pricing.module.css";

/** Long enough that dragging a slider speaks once, when it stops. */
const SPEAK_AFTER = 700;

export function PricingBoard() {
  const [month, setMonth] = useState<Level["sample"]>(LEVELS[1].sample);
  const [spoken, setSpoken] = useState("");
  const touched = useRef(false);
  const tags = useRef<HTMLUListElement>(null);
  const { count, dollars } = month;
  const { level: shown } = monthOf(dollars * 100, count);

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
      const { keep, level } = monthOf(dollars * 100, count);
      setSpoken(
        `At ${level.percent}% you keep ${usd(keep)} a month. ${verdict(dollars * 100, count)}`
      );
    }, SPEAK_AFTER);
    return () => clearTimeout(timer);
  }, [dollars, count]);

  const change = (next: Partial<Level["sample"]>) => {
    touched.current = true;
    setMonth((now) => ({ ...now, ...next }));
  };

  return (
    <div className={styles.hang}>
      <ul className={styles.tags} ref={tags}>
        {LEVELS.map((level) => (
          <PricingTag
            key={level.id}
            level={level}
            onPick={() => change(level.sample)}
            shown={level === shown}
          />
        ))}
      </ul>
      <PricingIncluded />
      <PricingReceipt
        count={count}
        dollars={dollars}
        onCount={(value) => change({ count: value })}
        onDollars={(value) => change({ dollars: value })}
      />
      <p aria-live="polite" className="sr-only">
        {spoken}
      </p>
    </div>
  );
}
