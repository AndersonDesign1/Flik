"use client";

import Link from "next/link";
import { useRef } from "react";
import { Prop } from "@/components/landing/prop";
import { ease } from "@/components/landing/scroll";
import { Button } from "@/components/ui/button";
import { Job } from "./job";
import { BOTTLE } from "./measures";
import { between, Held, hold } from "./pocket-tool";
import styles from "./scenes.module.css";

const WAITING = { turn: 158, x: 150, y: 10 };
const LEAVING = { turn: 140, x: 140, y: 70 };

/** The opener takes the cap off payday. */
export function PaydayJob() {
  const arena = useRef<HTMLDivElement>(null);
  const hand = useRef<HTMLDivElement>(null);
  const mouth = useRef<HTMLSpanElement>(null);
  const cap = useRef<HTMLDivElement>(null);

  const play = (u: number) => {
    if (!(arena.current && mouth.current)) {
      return;
    }
    const box = arena.current.getBoundingClientRect();
    const spot = mouth.current.getBoundingClientRect();
    const grip = {
      turn: 172,
      x: ((spot.left - box.left) / box.width) * 100,
      y: ((spot.top - box.top) / box.height) * 100,
    };
    const lift = ease(u, 0.28, 0.42);
    hold(
      hand.current,
      u < 0.42
        ? {
            ...between(WAITING, grip, ease(u, 0, 0.26)),
            turn:
              WAITING.turn +
              (grip.turn - WAITING.turn) * ease(u, 0, 0.26) +
              lift * 24,
          }
        : between(
            { ...grip, turn: grip.turn + 24 },
            LEAVING,
            ease(u, 0.46, 0.74)
          )
    );
    if (cap.current) {
      // Up, over and out of the way, turning as it goes.
      const t = ease(u, 0.38, 0.74);
      const x = grip.x - t * 34;
      const y = grip.y - Math.sin(t * Math.PI * 0.72) * 34 + t * 24;
      cap.current.style.transform = `translate3d(${x.toFixed(2)}%, ${y.toFixed(2)}%, 0)`;
      const face = cap.current.firstElementChild as HTMLElement;
      face.style.transform = `rotate(${(-t * 380).toFixed(1)}deg)`;
    }
  };

  return (
    <Job
      after={
        <Button asChild size="lg">
          <Link href="/pricing">Compare plans</Link>
        </Button>
      }
      draw={play}
      ground="bg-tint-sun text-tint-foreground"
      id="get-paid"
      line="Money reaches your bank within 24 hours on Pro and Business, and in 3 to 5 business days on Starter. Add your bank once."
      title={
        <>
          <span>Pop open</span>
          <span>payday</span>
        </>
      }
    >
      <div aria-hidden className="absolute inset-0" ref={arena}>
        <div className={styles.bottle}>
          <Prop name="bottle" sizes="(min-width: 1024px) 320px, 44vw" />
          <span
            className="absolute size-0"
            ref={mouth}
            style={{ left: `${BOTTLE.mouth.x}%`, top: `${BOTTLE.mouth.y}%` }}
          />
        </div>
        <Held arm="opener" ref={hand} />
        <div className={styles.cap} ref={cap}>
          <span>
            <Prop name="bottlecap" sizes="160px" />
          </span>
        </div>
      </div>
    </Job>
  );
}
