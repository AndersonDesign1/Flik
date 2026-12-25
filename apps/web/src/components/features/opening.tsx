"use client";

import { useRef } from "react";
import scene from "@/components/landing/scene.module.css";
import { ease, useSteps } from "@/components/landing/scroll";
import { Stops } from "@/components/landing/stops";
import { cn } from "@/lib/utils";
import { PocketTool, spread } from "./pocket-tool";
import styles from "./scenes.module.css";

const JOBS = [
  { id: "sell", name: "Price" },
  { id: "deliver", name: "Deliver" },
  { id: "get-paid", name: "Get paid" },
  { id: "look-good", name: "Look good" },
  { id: "keep-count", name: "Keep count" },
];

/** Each arm flicks out a moment after the last, and a little too far. */
const flicked = (at: number, index: number) => {
  const u = ease(at, index * 0.13, index * 0.13 + 0.3);
  return u + Math.sin(u * Math.PI) * 0.08;
};

/** A closed tool on the table. One push, and all five arms are out. */
export function Opening() {
  const track = useRef<HTMLElement>(null);
  const tool = useRef<HTMLDivElement>(null);
  const floor = useRef<HTMLDivElement>(null);

  useSteps(
    track,
    1,
    (at) => {
      spread(tool.current, (index) => flicked(at, index));
      if (floor.current) {
        const u = ease(at, 0, 0.7);
        floor.current.style.transform = `translate3d(0, ${(u * 14).toFixed(2)}%, 0) rotate(${(-9 + u * 5).toFixed(2)}deg)`;
      }
    },
    0.45
  );

  return (
    <section
      className={cn(
        styles.opening,
        "bg-tint-violet text-tint-foreground -mt-16"
      )}
      ref={track}
    >
      <Stops steps={1} />
      <div className={cn(styles.table, "bg-tint-violet")} data-screen>
        <div className={styles.top}>
          <h1
            className={cn(
              scene.giant,
              styles.headline,
              styles.wide,
              "font-display"
            )}
          >
            <span>One tool,</span>
            <span>five jobs</span>
          </h1>
          <p className="text-body-lg pt-4 text-pretty lg:pt-0">
            Everything a store has to do comes with yours. It all folds into one
            place.
          </p>
        </div>
        <div className={styles.pocket}>
          <div ref={floor}>
            <PocketTool ref={tool} />
          </div>
        </div>
        <nav aria-label="On this page">
          <ul className={styles.jobs}>
            {JOBS.map(({ id, name }) => (
              <li key={id}>
                <a
                  className="text-title-2 inline-flex min-h-11 items-center underline-offset-4 hover:underline lg:min-h-9"
                  href={`#${id}`}
                >
                  {name}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </section>
  );
}
