"use client";

import Image from "next/image";
import { useRef } from "react";
import type { Pose } from "@/components/landing/flight";
import { fly, pose } from "@/components/landing/flight";
import type { GoodId } from "@/components/landing/goods";
import { GOODS, goodImage, usd } from "@/components/landing/goods";
import scene from "@/components/landing/scene.module.css";
import screen from "@/components/landing/screen.module.css";
import { ease, useSteps } from "@/components/landing/scroll";
import { Stops } from "@/components/landing/stops";
import { cn } from "@/lib/utils";
import { ARRANGED } from "./poses";
import styles from "./rearrange.module.css";

const ITEMS: GoodId[] = ["can", "box", "cass", "font", "book"];

/** One wall, one set and one line for each layout. */
const LAYOUTS = [
  {
    line: "On Flik you change the layout, not only the colours. This one is Shelf.",
    wall: "bg-tint-sun",
  },
  {
    line: "Magazine gives one product the cover and lists the rest.",
    wall: "bg-tint-blue",
  },
  {
    line: "Tabletop lays everything out at once, big and small.",
    wall: "bg-tint-pink",
  },
  {
    line: "Index is a list you read down, for stores with a lot to sell.",
    wall: "bg-tint-sand",
  },
] as const;

const LAST = LAYOUTS.length - 1;

/** When each product sets off and lands, one shortly after the other. */
const LEAVES = 0.1;
const AFTER = 0.06;
const TAKES = 0.4;

const fade = (element: Element | undefined, opacity: number) => {
  if (element instanceof HTMLElement) {
    element.style.opacity = opacity.toFixed(3);
  }
};

function Row({ id }: { id: GoodId }) {
  return (
    <li>
      <span>{GOODS[id].name}</span>
      <span className="tabular-nums">{usd(GOODS[id].price, true)}</span>
    </li>
  );
}

/** Five products move themselves from one layout to the next. */
export function Rearrange() {
  const track = useRef<HTMLElement>(null);
  const items = useRef<HTMLDivElement>(null);
  const walls = useRef<HTMLDivElement>(null);
  const sets = useRef<HTMLDivElement>(null);
  const lines = useRef<HTMLDivElement>(null);

  useSteps(
    track,
    LAST,
    (at) => {
      const from = Math.min(LAST - 1, Math.floor(at));
      const u = at - from;
      const shape = window.innerWidth >= 1024 ? "wide" : "small";
      const [start, end]: Pose[][] = [
        ARRANGED[from][shape],
        ARRANGED[from + 1][shape],
      ];
      for (const [index, item] of [
        ...(items.current?.children ?? []),
      ].entries()) {
        const leaves = LEAVES + index * AFTER;
        pose(
          item as HTMLElement,
          fly(u, [leaves, leaves + TAKES], [start[index], end[index]], 3)
        );
      }
      for (const index of LAYOUTS.keys()) {
        const goes = index === from ? 1 - ease(u, 0, 0.12) : 0;
        const comes = index === from + 1 ? ease(u, 0.78, 1) : 0;
        fade(sets.current?.children[index], Math.max(goes, comes));
        fade(lines.current?.children[index], Math.max(goes, comes));
        const over = index === from + 1 ? ease(u, 0.1, 0.6) : 0;
        fade(walls.current?.children[index], index <= from ? 1 : over);
      }
    },
    0.5
  );

  return (
    <section
      className={cn(styles.track, "text-tint-foreground -mt-16")}
      data-screen
      ref={track}
    >
      <Stops steps={LAST} />
      <div className={cn(screen.screen, styles.stage)}>
        <div aria-hidden className={styles.walls} ref={walls}>
          {LAYOUTS.map(({ wall }) => (
            <div className={wall} key={wall} />
          ))}
        </div>
        <div aria-hidden className={styles.sets} ref={sets}>
          <div className={styles.shelf}>
            <span className="bg-shelf" />
            <span className="bg-shelf" />
          </div>
          <div className={styles.magazine}>
            <div className="bg-background" />
            <p className={cn(scene.giant, "font-display")}>Golden hour</p>
            <ul className="font-display">
              {ITEMS.slice(1).map((id) => (
                <Row id={id} key={id} />
              ))}
            </ul>
          </div>
          <div className={styles.table}>
            <span className="bg-background" />
          </div>
          <ul className={cn(styles.index, "font-display")}>
            {ITEMS.map((id) => (
              <Row id={id} key={id} />
            ))}
          </ul>
        </div>
        <div aria-hidden className={styles.items} ref={items}>
          {ITEMS.map((id) => (
            <div key={id}>
              <Image
                alt=""
                height={900}
                loading="eager"
                sizes="(min-width: 1024px) 560px, 60vw"
                src={goodImage(id)}
                width={900}
              />
            </div>
          ))}
        </div>
        <div className={styles.words}>
          <h1 className={cn(scene.giant, styles.title, "font-display")}>
            Move the <span>furniture</span>
          </h1>
          <div className={styles.lines} ref={lines}>
            {LAYOUTS.map(({ line }) => (
              <p className="text-body lg:text-title-2 text-pretty" key={line}>
                {line}
              </p>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
