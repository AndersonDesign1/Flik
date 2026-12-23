"use client";

import { useId, useState } from "react";
import { QuestionCard } from "@/components/landing/questions-card";
import { QUESTIONS } from "@/components/landing/questions-list";
import { cn } from "@/lib/utils";
import styles from "./questions.module.css";

/** The door sign and the four cards: the first one turned opens the shop. */
export function QuestionsBoard() {
  const id = useId();
  const [turned, setTurned] = useState<readonly number[]>([]);
  const [opened, setOpened] = useState(false);

  const turn = (index: number) => {
    setOpened(true);
    setTurned((current) =>
      current.includes(index)
        ? current.filter((item) => item !== index)
        : [...current, index]
    );
  };

  return (
    <div className={styles.layout}>
      <div className={styles.door}>
        <div className="flex flex-col gap-4">
          <h2 className="font-display text-display-md md:text-display-xl text-balance">
            Before you open the doors
          </h2>
          <p className="text-body-lg text-muted-foreground">
            Turn a card over and the shop is open.
          </p>
        </div>
        <div
          aria-hidden
          className={styles.sign}
          data-open={opened || undefined}
        >
          <svg aria-hidden="true" fill="none" viewBox="0 0 300 76">
            <path
              d="M60 76 150 8l90 68"
              stroke="currentColor"
              strokeWidth="3"
            />
            <circle cx="150" cy="9" fill="currentColor" r="7" />
          </svg>
          <div className={cn(styles.board, "font-display")}>
            <span>Closed</span>
            <span>Open</span>
          </div>
        </div>
      </div>
      <ul className="grid gap-4 sm:grid-cols-2 md:gap-5">
        {QUESTIONS.map((item, index) => (
          <QuestionCard
            {...item}
            id={`${id}-${index}`}
            key={item.question}
            onTurn={() => turn(index)}
            open={turned.includes(index)}
          />
        ))}
      </ul>
    </div>
  );
}
