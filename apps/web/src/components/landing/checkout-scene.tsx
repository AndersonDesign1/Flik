"use client";

import { useRef } from "react";
import { fly, pose } from "@/components/landing/flight";
import { Prop } from "@/components/landing/prop";
import { ease, useSteps } from "@/components/landing/scroll";
import { Stops } from "@/components/landing/stops";
import { cn } from "@/lib/utils";
import styles from "./checkout-scene.module.css";
import scene from "./scene.module.css";

const CARD = {
  small: {
    away: { size: 1.12, turn: 30, x: 62, y: -16 },
    rest: { size: 0.9, turn: 14, x: 20, y: 25 },
    tap: { size: 1, turn: -8, x: 16, y: 12 },
  },
  wide: {
    away: { size: 1.12, turn: 26, x: 42, y: -20 },
    rest: { size: 1, turn: 14, x: 36, y: 24 },
    tap: { size: 1, turn: -8, x: 29, y: 4 },
  },
};

/** The card comes in through the words, taps the terminal, and it's paid. */
export function Checkout() {
  const track = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const terminal = useRef<HTMLDivElement>(null);

  useSteps(
    track,
    1,
    (at) => {
      const { away, rest, tap } =
        CARD[window.innerWidth >= 1024 ? "wide" : "small"];
      pose(
        card.current,
        at < 0.6
          ? fly(at, [0.05, 0.58], [away, tap], 6)
          : fly(at, [0.62, 1], [tap, rest], 0)
      );
      if (terminal.current) {
        // Gives a little under the tap.
        const give = ease(at, 0.46, 0.58) * (1 - ease(at, 0.58, 0.8));
        terminal.current.style.transform = `rotate(${(-give * 5).toFixed(2)}deg) translateY(${(give * 2.5).toFixed(2)}%)`;
        terminal.current.toggleAttribute("data-paid", at > 0.56);
      }
    },
    0.6
  );

  return (
    <div
      className={cn(scene.track, "text-tint-foreground")}
      data-screen
      ref={track}
    >
      <Stops steps={1} />
      <div className={cn(scene.stage, styles.stage, "bg-tint-sun")}>
        <header className={styles.head}>
          <h2 className="text-title-2 lg:text-title-1">
            Everything you need to sell
          </h2>
          <p className="text-body-sm lg:text-body">
            It’s in every plan, unless the label says Pro or Business.
          </p>
        </header>
        <h3 className={cn(scene.giant, styles.words, "font-display")}>
          <span>One page, </span>
          <span>and it’s </span>
          <span>paid</span>
        </h3>
        <div aria-hidden className={styles.terminal} ref={terminal}>
          <Prop name="terminal" sizes="(min-width: 1024px) 480px, 70vw" />
          <Prop name="terminal-paid" sizes="(min-width: 1024px) 480px, 70vw" />
        </div>
        {/* Some of the words again, in front of the terminal. */}
        <p
          aria-hidden
          className={cn(
            scene.giant,
            styles.words,
            styles.front,
            "font-display"
          )}
        >
          <span>One page, </span>
          <span>and it’s </span>
          <span>paid</span>
        </p>
        <div aria-hidden className={styles.card} data-thrown ref={card}>
          <Prop name="card" sizes="(min-width: 1024px) 420px, 60vw" />
        </div>
        <p className={cn(styles.note, "text-body lg:text-body-lg text-pretty")}>
          Cards and phone wallets. Sales tax and currency follow the customer.
        </p>
      </div>
    </div>
  );
}
