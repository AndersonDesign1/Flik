"use client";

import { useRef } from "react";
import scene from "@/components/landing/scene.module.css";
import screen from "@/components/landing/screen.module.css";
import { ease, useSteps } from "@/components/landing/scroll";
import { Stops } from "@/components/landing/stops";
import { cn } from "@/lib/utils";
import { BestSellers, Numbers, Orders, SalesChart } from "./panels";
import { Shell } from "./shell";
import styles from "./tour.module.css";
import { WORKSPACES } from "./workspaces";

const SEEN = [
  {
    line: "Sales, earnings, orders and customers. Run along a line to read any one day.",
    Panel: Numbers,
    title: "What came in",
  },
  {
    line: "The dashed line is the month before. Switch to 12 months to see the year.",
    Panel: SalesChart,
    title: "How it compares",
  },
  {
    line: "Open an order to see what the buyer paid, Flik’s fee and what’s yours.",
    Panel: Orders,
    title: "Where it went",
  },
  {
    line: "Your products, best first. Orders and customers download as a CSV file.",
    Panel: BestSellers,
    title: "What sells",
  },
] as const;

const LAST = SEEN.length - 1;
const DIM = 0.28;

/** One long dashboard page that moves past a window, part by part. */
export function Tour() {
  const track = useRef<HTMLElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLDivElement>(null);

  useSteps(
    track,
    LAST,
    (at) => {
      const from = Math.min(LAST - 1, Math.floor(at));
      const u = at - from;
      const moved = ease(u, 0.08, 0.7);
      const parts = [...(page.current?.children ?? [])] as HTMLElement[];
      const room = page.current?.parentElement?.clientHeight ?? 0;
      const middle = (part: HTMLElement) =>
        Math.max(
          0,
          Math.min(
            part.offsetTop - 16,
            part.offsetTop + part.offsetHeight / 2 - room / 2,
            (page.current?.offsetHeight ?? 0) - room
          )
        );
      const start = middle(parts[from]);
      const y = start + (middle(parts[from + 1]) - start) * moved;
      if (page.current) {
        page.current.style.transform = `translate3d(0, ${(-y).toFixed(1)}px, 0)`;
      }
      for (const [index, part] of parts.entries()) {
        const near = Math.max(0, 1 - Math.abs(from + moved - index));
        part.style.opacity = (DIM + (1 - DIM) * near).toFixed(3);
        part.inert = near < 0.5;
      }
      for (const [index, line] of [
        ...(words.current?.children ?? []),
      ].entries()) {
        const goes = index === from ? 1 - ease(u, 0, 0.14) : 0;
        const comes = index === from + 1 ? ease(u, 0.75, 1) : 0;
        (line as HTMLElement).style.opacity = Math.max(goes, comes).toFixed(3);
      }
    },
    0.5
  );

  return (
    <section
      aria-label="A look around the dashboard"
      className={cn(styles.track, "text-shelf-foreground")}
      data-screen
      id="look-around"
      ref={track}
    >
      <Stops steps={LAST} />
      <div className={cn(screen.screen, styles.stage, "bg-shelf")}>
        <div className={styles.words} ref={words}>
          {SEEN.map(({ line, title }) => (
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
              <p className="text-body lg:text-body-lg text-shelf-muted text-pretty">
                {line}
              </p>
            </div>
          ))}
        </div>
        <Shell
          className={styles.window}
          open="/sell"
          title="Overview"
          workspace={WORKSPACES.sell}
        >
          <div className={styles.page} ref={page}>
            {SEEN.map(({ Panel, title }) => (
              <div key={title}>
                <Panel />
              </div>
            ))}
          </div>
        </Shell>
      </div>
    </section>
  );
}
