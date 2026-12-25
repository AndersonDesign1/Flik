"use client";

import { useRef } from "react";
import { Prop } from "@/components/landing/prop";
import { ease } from "@/components/landing/scroll";
import { Job } from "./job";
import { LOCKER } from "./measures";
import { between, Held, hold } from "./pocket-tool";
import styles from "./scenes.module.css";

const FILES = [
  { name: "night-bus.zip", size: "214 MB" },
  { name: "preview.wav", size: "18 MB" },
  { name: "licence.pdf", size: "96 KB" },
];

const WAITING = { turn: 170, x: 150, y: 20 };
const LEAVING = { turn: 150, x: 128, y: 74 };

/** The key opens the locker, and everything that was bought is in it. */
export function DeliverJob() {
  const hand = useRef<HTMLDivElement>(null);
  const door = useRef<HTMLDivElement>(null);
  const hole = useRef<HTMLSpanElement>(null);
  const arena = useRef<HTMLDivElement>(null);

  const play = (u: number) => {
    if (door.current) {
      door.current.style.transform = `rotateY(${(-112 * ease(u, 0.4, 0.72)).toFixed(2)}deg)`;
    }
    if (!(hole.current && arena.current)) {
      return;
    }
    // Where the keyhole is in this window.
    const box = arena.current.getBoundingClientRect();
    const spot = hole.current.getBoundingClientRect();
    const lock = {
      turn: 180,
      x: ((spot.left - box.left) / box.width) * 100,
      y: ((spot.top - box.top) / box.height) * 100,
    };
    const nudge = Math.sin(ease(u, 0.27, 0.42) * Math.PI) * 7;
    hold(
      hand.current,
      u < 0.42
        ? {
            ...between(WAITING, lock, ease(u, 0, 0.27)),
            turn:
              WAITING.turn +
              (lock.turn - WAITING.turn) * ease(u, 0, 0.27) +
              nudge,
          }
        : between(lock, LEAVING, ease(u, 0.42, 0.7))
    );
  };

  return (
    <Job
      draw={play}
      ground="bg-tint-blue text-tint-foreground"
      id="deliver"
      line="Every file lands in the buyer’s library when they pay. If you archive a product, they keep it."
      title={
        <>
          <span>Paid, then</span>
          <span>delivered</span>
        </>
      }
    >
      <div className="absolute inset-0" ref={arena}>
        <div className={styles.locker}>
          <Prop name="locker" sizes="(min-width: 1024px) 420px, 66vw" />
          <div className={styles["opening-of"]} style={LOCKER.opening}>
            <ul className={styles.files}>
              {FILES.map(({ name, size }) => (
                <li key={name}>
                  <span className={styles.file}>
                    <span className="text-caption lg:text-label truncate">
                      {name}
                    </span>
                    <span className="text-caption tabular-nums max-sm:hidden">
                      {size}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
            <div aria-hidden className={styles.door} ref={door}>
              <Prop
                name="locker-door"
                sizes="(min-width: 1024px) 360px, 60vw"
              />
            </div>
            <span
              aria-hidden
              className="absolute size-0"
              ref={hole}
              style={LOCKER.hole}
            />
          </div>
        </div>
        <Held arm="key" ref={hand} />
      </div>
    </Job>
  );
}
