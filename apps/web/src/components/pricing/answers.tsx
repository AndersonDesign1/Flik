"use client";

import { useRef } from "react";
import { Prop } from "@/components/landing/prop";
import scene from "@/components/landing/scene.module.css";
import { ease, useDrift } from "@/components/landing/scroll";
import { cn } from "@/lib/utils";
import styles from "./answers.module.css";

const ANSWERS = [
  {
    answer:
      "No. Starter has no monthly fee and needs no card, so you only pay when something sells.",
    question: "Do I pay before I sell anything?",
  },
  {
    answer:
      "Pro is free for 1 month. You add a card to start, and you can cancel before the month is over.",
    question: "How does the free month work?",
  },
  {
    answer:
      "Above $1,450 a month in sales, Pro costs you less than Starter. Above $2,500, Business does.",
    question: "When is a bigger plan worth it?",
  },
  {
    answer:
      "Within 24 hours on Pro and Business. On Starter it takes 3 to 5 business days.",
    question: "How fast do I get my money?",
  },
  {
    answer:
      "Not yet. We’re building it for Pro and Business, and your store lives at flikapp.xyz until then.",
    question: "Can I use my own domain?",
  },
];

/** A fortune cookie, and the slips that were in it. All of them are open. */
export function Answers() {
  const scope = useRef<HTMLElement>(null);
  const slips = useRef<HTMLUListElement>(null);

  // They slide out of the cookie as it comes up, and lie still once it's there.
  useDrift(scope, (at) => {
    for (const [index, slip] of [
      ...(slips.current?.children ?? []),
    ].entries()) {
      const out = ease(at, 0.12 + index * 0.025, 0.32 + index * 0.025);
      (slip as HTMLElement).style.translate = `${(out - 1) * 45}% 0`;
    }
  });

  return (
    <section
      aria-labelledby="answers-title"
      className={cn(styles.answers, "bg-tint-violet text-tint-foreground")}
      data-screen
      id="answers"
      ref={scope}
    >
      <h2
        className={cn(scene.giant, styles.title, "font-display")}
        id="answers-title"
      >
        <span>Fair</span>
        <span>questions</span>
      </h2>
      <div aria-hidden className={styles.cookie}>
        <Prop name="cookie" sizes="(min-width: 1024px) 34vw, 45vw" />
      </div>
      <ul className={styles.slips} ref={slips}>
        {ANSWERS.map(({ answer, question }) => (
          <li className={styles.slip} key={question}>
            <h3 className="font-display text-title-2 lg:text-title-1 text-balance">
              {question}
            </h3>
            <p className="text-body-sm lg:text-body text-pretty tabular-nums">
              {answer}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
