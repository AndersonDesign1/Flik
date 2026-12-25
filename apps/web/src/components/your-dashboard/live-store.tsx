"use client";

import { useRef } from "react";
import { GOODS, usd } from "@/components/landing/goods";
import scene from "@/components/landing/scene.module.css";
import screen from "@/components/landing/screen.module.css";
import { ease, useSteps } from "@/components/landing/scroll";
import { Stops } from "@/components/landing/stops";
import { Pawn } from "@/components/live/pawn";
import { cn } from "@/lib/utils";
import styles from "./live-store.module.css";

const PRICE = usd(GOODS.box.price, true);

const TOLD = [
  {
    line: "See who’s in your store while they’re still there, without a refresh.",
    title: "Someone walks in",
  },
  {
    line: "You see what’s in every bag, and what it’s all worth.",
    title: "They like something",
  },
  {
    line: "Everyone about to pay, before a cent has moved.",
    title: "They’re at the till",
  },
  {
    line: "A bell rings on your dashboard, then gets out of your way.",
    title: `Sold, for ${PRICE}`,
  },
] as const;

const LAST = TOLD.length - 1;

const SPOTS = [
  {
    label: "Looking around",
    others: ["var(--tint-sun)", "var(--logo-white)"],
  },
  {
    label: "Something in their bag",
    others: ["var(--tint-blue)"],
  },
  { label: "At the checkout", others: [] },
] as const;

/** How many are at each spot at every step: the ones drawn, counted. */
const COUNTS = [
  [3, 1, 0],
  [2, 2, 0],
  [2, 1, 1],
  [2, 1, 0],
] as const;

/** Where the shopper stands at every step, in shares of the floor. */
const STANDS = [0.27, 0.59, 0.88, 1.12];

const HOPS = 5;
const HOP = 0.035;
const LEAN = 5;

/** The numbers behind them, and the words above. */
function tell(
  floor: HTMLElement,
  words: HTMLElement | null,
  from: number,
  u: number,
  arrived: boolean
) {
  const now = COUNTS[arrived ? from + 1 : from];
  const counts = floor.querySelectorAll<HTMLElement>("[data-count]");
  for (const [index, count] of counts.entries()) {
    const text = String(now[index]);
    if (count.textContent !== text) {
      count.textContent = text;
    }
  }
  for (const [index, line] of [...(words?.children ?? [])].entries()) {
    const goes = index === from ? 1 - ease(u, 0, 0.14) : 0;
    const comes = index === from + 1 ? ease(u, 0.75, 1) : 0;
    (line as HTMLElement).style.opacity = Math.max(goes, comes).toFixed(3);
  }
}

/** One shopper crosses the live floor, from the door to a sale. */
export function LiveStore() {
  const track = useRef<HTMLElement>(null);
  const floor = useRef<HTMLDivElement>(null);
  const shopper = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLDivElement>(null);

  useSteps(
    track,
    LAST,
    (at) => {
      const from = Math.min(LAST - 1, Math.floor(at));
      const u = at - from;
      const walked = ease(u, 0.06, 0.7);
      const root = floor.current;
      const figure = shopper.current;
      if (!(root && figure)) {
        return;
      }
      const { offsetHeight: tall, offsetWidth: wide } = figure;
      const x = STANDS[from] + (STANDS[from + 1] - STANDS[from]) * walked;
      const stride = Math.sin(walked * Math.PI * HOPS);
      const lean = LEAN * stride * Math.sin(walked * Math.PI);
      figure.style.transform = `translate3d(${(x * root.offsetWidth - wide / 2).toFixed(1)}px, ${(-Math.abs(stride) * tall * HOP).toFixed(1)}px, 0) rotate(${lean.toFixed(2)}deg)`;

      const box = figure.lastElementChild as HTMLElement;
      box.style.opacity = from === 0 ? ease(u, 0.6, 0.75).toFixed(3) : "1";

      tell(root, words.current, from, u, walked > 0.6);
    },
    0.5
  );

  return (
    <section
      aria-label="Your store, live"
      className={cn(styles.track, "text-tint-foreground")}
      data-screen
      id="live"
      ref={track}
    >
      <Stops steps={LAST} />
      <div className={cn(screen.screen, styles.stage, "bg-tint-pink")}>
        <div className={styles.words} ref={words}>
          {TOLD.map(({ line, title }) => (
            <div key={title}>
              <h2
                className={cn(
                  scene.giant,
                  styles.title,
                  "font-display text-balance"
                )}
              >
                {title}
              </h2>
              <p className="text-body-lg text-pretty">{line}</p>
            </div>
          ))}
        </div>
        <div aria-hidden className={styles.floor} ref={floor}>
          {SPOTS.map(({ label, others }, spot) => (
            <div className={styles.spot} key={label}>
              <div className={styles.room}>
                <span
                  className={cn(styles.count, "font-display tabular-nums")}
                  data-count
                >
                  {COUNTS[0][spot]}
                </span>
                {spot === LAST - 1 ? <span className={styles.till} /> : null}
                <div className={styles.others}>
                  {others.map((coat) => (
                    <div className={styles.other} key={coat}>
                      <Pawn
                        carries={spot === 1 ? "design" : null}
                        coat={coat}
                        id={coat}
                      />
                    </div>
                  ))}
                </div>
              </div>
              <p className="text-body-sm sm:text-title-2">{label}</p>
            </div>
          ))}
          <div className={styles.shopper} ref={shopper}>
            <Pawn coat="var(--shelf)" id="shopper" />
            <div className={styles.carrying}>
              <Pawn carries="templates" coat="var(--shelf)" id="shopper" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
