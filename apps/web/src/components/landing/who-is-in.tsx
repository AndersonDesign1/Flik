"use client";

import Link from "next/link";
import { useRef } from "react";
import { Prop } from "@/components/landing/prop";
import { ease, useSteps } from "@/components/landing/scroll";
import { Stops } from "@/components/landing/stops";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import scene from "./scene.module.css";
import screen from "./screen.module.css";
import styles from "./who-is-in.module.css";

/** What the counter counts at every step, and the digits on its drums. */
const COUNTED = [
  {
    drums: [0, 2, 4],
    label: "Looking around",
    line: "Everyone in your store right now, and what’s on their screen.",
  },
  {
    drums: [0, 0, 8],
    label: "Something in their bag",
    line: "What they’ve picked, and what it’s all worth.",
  },
  {
    drums: [0, 0, 3],
    label: "At the checkout",
    line: "Follow them all the way to the sale. No refresh needed.",
  },
] as const;

const LAST = COUNTED.length - 1;
const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
/** How far the lever goes down, as a share of its height. */
const PRESS = 17;

/** Every scroll clicks a door counter on, from looking around to paying. */
export function WhoIsIn() {
  const track = useRef<HTMLElement>(null);
  const counter = useRef<HTMLDivElement>(null);
  const lever = useRef<HTMLDivElement>(null);
  const captions = useRef<HTMLDivElement>(null);

  useSteps(
    track,
    LAST,
    (at) => {
      const from = Math.min(LAST - 1, Math.floor(at));
      const u = at - from;
      const press = ease(u, 0.03, 0.2) * (1 - ease(u, 0.24, 0.46));
      if (lever.current) {
        lever.current.style.transform = `translateY(${(press * PRESS).toFixed(2)}%)`;
      }
      const reels =
        counter.current?.querySelectorAll<HTMLElement>("[data-reel]") ?? [];
      for (const [place, reel] of reels.entries()) {
        const was = COUNTED[from].drums[place];
        const will = COUNTED[from + 1].drums[place];
        // The last drum turns first, like on a real one.
        const late = (reels.length - 1 - place) * 0.08;
        const digit = was + (will - was) * ease(u, 0.16 + late, 0.6 + late);
        reel.style.transform = `translateY(${(digit * -10).toFixed(2)}%)`;
      }
      for (const [index, caption] of [
        ...(captions.current?.children ?? []),
      ].entries()) {
        const goes = index === from ? 1 - ease(u, 0, 0.14) : 0;
        const comes = index === from + 1 ? ease(u, 0.75, 1) : 0;
        (caption as HTMLElement).style.opacity = Math.max(goes, comes).toFixed(
          3
        );
      }
    },
    0.5
  );

  return (
    <section
      aria-labelledby="who-title"
      className={cn(styles.track, "text-tint-foreground")}
      data-screen
      id="live"
      ref={track}
    >
      <Stops steps={LAST} />
      <div className={cn(screen.screen, styles.stage, "bg-tint-blue")}>
        <h2
          className={cn(scene.giant, styles.words, "font-display")}
          id="who-title"
        >
          <span>See who’s </span>
          <span>in your </span>
          <span>store</span>
        </h2>
        <div className={styles.told}>
          <div className={styles.captions} ref={captions}>
            {COUNTED.map(({ label, line }) => (
              <div key={label}>
                <h3 className="text-title-2 lg:text-title-1">{label}</h3>
                <p className="text-body lg:text-body-lg text-pretty">{line}</p>
              </div>
            ))}
          </div>
          <Button asChild className="h-11">
            <Link href="/your-dashboard">See the dashboard</Link>
          </Button>
        </div>
        <div aria-hidden className={styles.counter} ref={counter}>
          <div className={styles.lever} ref={lever}>
            <Prop
              name="clicker-thumb"
              sizes="(min-width: 1024px) 260px, 34vw"
            />
          </div>
          <Prop name="clicker" sizes="(min-width: 1024px) 620px, 86vw" />
          <div className={cn(styles.drums, "font-display tabular-nums")}>
            {COUNTED[0].drums.map((digit, place) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: they never move
              <div className={styles.drum} key={place}>
                <div
                  className={styles.reel}
                  data-reel
                  style={{ transform: `translateY(${digit * -10}%)` }}
                >
                  {DIGITS.map((sign) => (
                    <span key={sign}>{sign}</span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
