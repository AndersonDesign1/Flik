"use client";

import Image from "next/image";
import { useRef } from "react";
import { goodImage } from "@/components/landing/goods";
import { QUESTIONS } from "@/components/landing/questions-list";
import { ease, useDrift } from "@/components/landing/scroll";
import { hang, swing } from "@/components/landing/swing";
import { cn } from "@/lib/utils";
import styles from "./questions.module.css";

/**
 * Four shelves, each with a question and its answer in plain sight. The scroll
 * turns the sign on the door and moves what stands on the shelves along.
 */
export function QuestionsBoard() {
  const scope = useRef<HTMLDivElement>(null);
  const sign = useRef<HTMLDivElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const shelves = useRef<HTMLUListElement>(null);

  useDrift(scope, (at) => {
    hang(sign.current, swing(at, 0.1, 0.62, 5));
    if (board.current) {
      board.current.style.transform = `rotateX(${ease(at, 0.3, 0.46) * 180}deg)`;
    }
    const goods = shelves.current?.querySelectorAll("img") ?? [];
    for (const [place, good] of [...goods].entries()) {
      const along = (at - 0.5) * (place % 2 ? -1 : 1);
      good.style.translate = `${(along * 24).toFixed(2)}% 0`;
    }
  });

  return (
    <div className={styles.door} ref={scope}>
      <div className={styles.head}>
        <h2 className="font-display text-display-lg md:text-display-xl xl:text-display-2xl text-balance">
          Before you open the doors
        </h2>
        <div aria-hidden className={styles.sign} ref={sign}>
          <svg aria-hidden="true" fill="none" viewBox="0 0 300 120">
            <path
              d="M60 120 150 -20l90 140"
              stroke="currentColor"
              strokeWidth="3"
            />
          </svg>
          <div className={cn(styles.board, "font-display")} ref={board}>
            <span>Closed</span>
            <span>Open</span>
          </div>
        </div>
      </div>
      <ul className={styles.shelves} ref={shelves}>
        {QUESTIONS.map(({ answer, good, question }) => (
          <li key={question}>
            <h3 className="font-display text-title-1 md:text-display-md xl:text-display-lg text-balance">
              {question}
            </h3>
            <p className="text-body lg:text-body-lg text-muted-foreground text-pretty tabular-nums">
              {answer}
            </p>
            <Image
              alt=""
              draggable={false}
              height={400}
              sizes="240px"
              src={goodImage(good)}
              width={400}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
