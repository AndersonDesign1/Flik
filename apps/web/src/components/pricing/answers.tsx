"use client";

import { useRef } from "react";
import { Prop } from "@/components/landing/prop";
import scene from "@/components/landing/scene.module.css";
import { ease, useDrift } from "@/components/landing/scroll";
import { FEE_WORDS } from "@/lib/fee-words";
import { cn } from "@/lib/utils";
import styles from "./answers.module.css";

const ANSWERS = [
  {
    answer:
      "No. There’s no monthly fee and you don’t need a card. Flik only earns when something sells.",
    question: "Do I pay before I sell anything?",
  },
  {
    answer:
      "Card processing, file delivery and your store. It’s one fee, taken from the sale before the rest goes to you.",
    question: "What does the fee cover?",
  },
  {
    answer: `By itself. Before each sale we add up your last 30 days: ${FEE_WORDS.USD.drops}. If sales slow down, it goes back up.`,
    question: "How does my fee drop?",
  },
  {
    answer: "In 3 to 5 business days. Add your bank once, in Payouts.",
    question: "How fast do I get my money?",
  },
  {
    answer: `Yes. In naira Flik takes ${FEE_WORDS.NGN.first}, or ${FEE_WORDS.NGN.small}. By mobile money, like M-Pesa, it’s ${FEE_WORDS.MOBILE.first}. By card in pounds, euros and more, it’s ${FEE_WORDS.USD.first.replace("$", "")}. All of them drop as you grow.`,
    question: "Can I sell in naira or shillings?",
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
