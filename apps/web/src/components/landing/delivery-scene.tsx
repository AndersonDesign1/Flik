"use client";

import { useRef } from "react";
import type { Pose } from "@/components/landing/flight";
import { fly, pose } from "@/components/landing/flight";
import { Prop } from "@/components/landing/prop";
import type { PropName } from "@/components/landing/prop-sizes";
import { ease, useSteps } from "@/components/landing/scroll";
import { Stops } from "@/components/landing/stops";
import { cn } from "@/lib/utils";
import styles from "./delivery-scene.module.css";
import scene from "./scene.module.css";

/** The mouth of the mailbox, from the middle of the stage. */
const MOUTH = {
  small: { size: 0.3, turn: 24, x: 4, y: 20 },
  wide: { size: 0.3, turn: 24, x: 19, y: 20 },
};

const FILES: {
  arc: number;
  name: PropName;
  small: Pose;
  when: [number, number];
  wide: Pose;
}[] = [
  {
    arc: 26,
    name: "file-zip",
    small: { size: 0.9, turn: -14, x: -31, y: 31 },
    when: [0, 0.42],
    wide: { size: 1.1, turn: -14, x: -11, y: 25 },
  },
  {
    arc: 30,
    name: "file-pdf",
    small: { size: 0.9, turn: 10, x: 31, y: 3 },
    when: [0.21, 0.63],
    wide: { size: 1, turn: 10, x: 3, y: 17 },
  },
  {
    arc: 16,
    name: "file-wav",
    small: { size: 0.9, turn: -6, x: 3, y: 7 },
    when: [0.42, 0.84],
    wide: { size: 0.95, turn: 16, x: 42, y: -26 },
  },
];

/** Files fly past the words into a mailbox, and its flag goes up. */
export function Delivery() {
  const track = useRef<HTMLDivElement>(null);
  const files = useRef<HTMLDivElement>(null);
  const flag = useRef<HTMLDivElement>(null);

  useSteps(
    track,
    1,
    (at) => {
      const shape = window.innerWidth >= 1024 ? "wide" : "small";
      for (const [index, file] of [
        ...(files.current?.children ?? []),
      ].entries()) {
        const { arc, [shape]: start, when } = FILES[index];
        const element = file as HTMLElement;
        pose(element, fly(at, when, [start, MOUTH[shape]], arc));
        element.style.opacity = String(1 - ease(at, when[1] - 0.05, when[1]));
      }
      if (flag.current) {
        const up = ease(at, 0.84, 1);
        flag.current.style.transform = `rotate(${((1 - up) * 90).toFixed(2)}deg)`;
      }
    },
    0.42
  );

  return (
    <div
      className={cn(scene.track, "text-tint-foreground")}
      data-screen
      ref={track}
    >
      <Stops steps={1} />
      <div
        className={cn(scene.stage, scene.over, styles.stage, "bg-tint-blue")}
      >
        <h3 className={cn(scene.giant, styles.words, "font-display")}>
          <span>Files arrive </span>
          <span>
            when <span>they pay</span>
          </span>
        </h3>
        <div aria-hidden className={styles.files} data-thrown ref={files}>
          {FILES.map(({ name }) => (
            <div key={name}>
              <Prop name={name} sizes="(min-width: 1024px) 260px, 40vw" />
            </div>
          ))}
        </div>
        <div aria-hidden className={styles.mailbox}>
          <Prop name="mailbox" sizes="(min-width: 1024px) 560px, 80vw" />
          <div className={styles.side}>
            <div className={styles.flag} ref={flag}>
              <Prop name="mailflag" sizes="240px" />
            </div>
          </div>
        </div>
        <p className={cn(styles.note, "text-body lg:text-title-1 text-pretty")}>
          Each one stays in the customer’s library, ready to download again.
        </p>
      </div>
    </div>
  );
}
