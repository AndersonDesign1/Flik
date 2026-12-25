"use client";

import Link from "next/link";
import type { Ref } from "react";
import { useRef } from "react";
import { feeOn, GOODS } from "@/components/landing/goods";
import { ease } from "@/components/landing/scroll";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/seller-stats";
import { Job } from "./job";
import { LENS } from "./measures";
import { Held, hold } from "./pocket-tool";
import styles from "./scenes.module.css";

/** What sold, newest first, from the sample store. */
const SOLD = [
  "box",
  "can",
  "font",
  "cass",
  "box",
  "book",
  "can",
  "font",
  "box",
  "cass",
  "can",
  "book",
  "box",
  "font",
  "can",
  "cass",
  "box",
] as const;

/** How much bigger things are through the lens, if the glass has room. */
const POWER = 3;

/** The line the lens stops at. */
const READ = 4;

/** The lens goes down the page, then up to what that line left you. */
const PATH = [
  { at: 0, turn: 196, x: 130, y: 104 },
  { at: 0.2, turn: 208, x: 84, y: 82 },
  { at: 0.42, turn: 204, x: 15, y: 54 },
];

function along(u: number, end: { x: number; y: number }) {
  const path = [...PATH, { at: 0.7, turn: 220, ...end }];
  const next = Math.max(
    1,
    path.findIndex(({ at }) => at >= u)
  );
  const to = path[u >= 0.7 ? 3 : next];
  const from = path[(u >= 0.7 ? 3 : next) - 1];
  const t = ease(u, from.at, to.at);
  return {
    turn: from.turn + (to.turn - from.turn) * t,
    x: from.x + (to.x - from.x) * t,
    y: from.y + (to.y - from.y) * t,
  };
}

function Lines({ mark }: { mark?: Ref<HTMLElement> }) {
  return (
    <ul
      className={styles.lines}
      style={{ "--rows": SOLD.length } as React.CSSProperties}
    >
      {SOLD.map((id, index) => {
        const { name, price } = GOODS[id];
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: the same product sells more than once
          <li key={`${id}-${index}`}>
            <span className="truncate">{name}</span>
            <span className="tabular-nums">{formatMoney(price)}</span>
            <strong
              className="justify-self-end tabular-nums"
              ref={index === READ ? mark : undefined}
            >
              {formatMoney(price - feeOn(price))}
            </strong>
          </li>
        );
      })}
    </ul>
  );
}

/** A page of sales in small print. The lens reads what each one left you. */
export function CountJob() {
  const arena = useRef<HTMLDivElement>(null);
  const hand = useRef<HTMLDivElement>(null);
  const mark = useRef<HTMLElement>(null);
  const glass = useRef<HTMLDivElement>(null);
  const close = useRef<HTMLDivElement>(null);

  const play = (u: number) => {
    if (!(arena.current && glass.current && close.current && mark.current)) {
      return;
    }
    const box = arena.current.getBoundingClientRect();
    const spot = mark.current.getBoundingClientRect();
    const wide = box.width;
    const high = box.height;
    const grip = along(u, {
      x: ((spot.left + spot.width / 2 - box.left) / wide) * 100,
      y: ((spot.top + spot.height / 2 - box.top) / high) * 100,
    });
    hold(hand.current, grip);
    const x = (grip.x / 100) * wide;
    const y = (grip.y / 100) * high;
    const r = glass.current.clientWidth / 2;
    const power = Math.min(POWER, (r * 2) / (spot.width * 1.35));
    glass.current.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    close.current.style.width = `${wide}px`;
    close.current.style.height = `${high}px`;
    close.current.style.transform = `translate3d(${(r - x * power).toFixed(1)}px, ${(r - y * power).toFixed(1)}px, 0) scale(${power.toFixed(2)})`;
  };

  return (
    <Job
      after={
        <Button asChild size="lg">
          <Link href="/your-dashboard">See the dashboard</Link>
        </Button>
      }
      draw={play}
      ground="bg-tint-sand text-tint-foreground"
      id="keep-count"
      line="Every sale, customer and payout, with what each order left you after the fee."
      near
      title={
        <>
          <span>Read the</span>
          <span>small print</span>
        </>
      }
    >
      <div aria-hidden className="absolute inset-0" ref={arena}>
        <div className={styles.ledger}>
          <Lines mark={mark} />
        </div>
        <div
          className={styles.glass}
          ref={glass}
          style={{
            height: `calc(var(--u) * ${LENS.across})`,
            width: `calc(var(--u) * ${LENS.across})`,
          }}
        >
          <div className={styles.close} ref={close}>
            <div className={styles.ledger}>
              <Lines />
            </div>
          </div>
        </div>
        <Held arm="lens" ref={hand} />
      </div>
    </Job>
  );
}
