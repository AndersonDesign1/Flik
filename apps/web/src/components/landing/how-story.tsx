"use client";

import type { ReactNode } from "react";
import { useRef } from "react";
import { playHow } from "@/components/landing/how-scene";
import { HowStage } from "@/components/landing/how-stage";
import { useBeats } from "@/components/landing/motion";
import { cn } from "@/lib/utils";
import styles from "./how.module.css";

const STEPS = [
  {
    beat: "upload",
    line: "Drop it in once and it’s a product, ready to stand on your shelf.",
    title: "Upload your file",
  },
  {
    beat: "price",
    line: "You see what you keep before anyone buys.",
    title: "Set your price",
  },
  {
    beat: "share",
    line: "Put it in your bio, your emails, anywhere people already find you.",
    title: "Share one link",
  },
  {
    beat: "paid",
    line: "Your customer pays and gets the file straight away.",
    title: "Get paid",
  },
] as const;

/**
 * One starter kit makes the whole trip. The words scroll as they always do,
 * and the stage beside them plays the step that is being read.
 */
export function HowStory({ children }: { children: ReactNode }) {
  const story = useRef<HTMLDivElement>(null);
  const active = useBeats(story, playHow);

  return (
    <div className={styles.story} ref={story}>
      <div className={styles.title}>{children}</div>
      <div className={styles.scene}>
        <HowStage />
      </div>
      <ol className={styles.steps}>
        {STEPS.map(({ beat, line, title }, index) => (
          <li
            aria-current={index === active ? "step" : undefined}
            className={cn(
              styles.step,
              active >= 0 && index !== active && styles.waiting
            )}
            data-beat={beat}
            key={beat}
          >
            <div className={styles.words}>
              <h3 className="font-display text-display-md lg:text-display-lg text-balance">
                {title}
              </h3>
              <p className="text-body-lg mt-2 max-w-[32ch] text-pretty lg:mt-3">
                {line}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
