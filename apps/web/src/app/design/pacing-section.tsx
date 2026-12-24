"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import type { GoodId } from "@/components/landing/goods";
import { GOODS, goodImage, usd } from "@/components/landing/goods";
import type { Spring } from "@/components/landing/scroll";
import { ease, follow, held } from "@/components/landing/scroll";
import { Button } from "@/components/ui/button";
import { SegmentedControl } from "@/components/ui/segmented-control";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

// The pace of the marketing pages, played by the same springs they use.
// The rules in full: docs/design-system/pacing.md.

const RULES: { id: string; rule: string; value: string }[] = [
  {
    id: "pace-one-push",
    rule: "One push of the scroll, one moment. The page holds until the next.",
    value: "1.05 windows a second",
  },
  {
    id: "pace-scene-speed",
    rule: "A scene never plays faster than the eye follows.",
    value: "0.4 to 0.8 steps a second",
  },
  {
    id: "pace-one-lead",
    rule: "The main thing stops, then the caption fades in.",
    value: "Stops at 0.7, reads from 0.75",
  },
  {
    id: "pace-full-screen",
    rule: "Every section is one whole screen, clear of the navbar.",
    value: "100svh, 34rem at least",
  },
  {
    id: "pace-small-extras",
    rule: "Decoration moves a little and never carries meaning.",
    value: "14° and 10% at most",
  },
  {
    id: "pace-way-out",
    rule: "The scrollbar, links and keys take over at once.",
    value: "Reduced motion scrolls plainly",
  },
];

const BELT: GoodId[] = ["can", "cass", "box", "font", "book"];
const LAST = BELT.length - 1;

const PACES = {
  calm: { label: "Flik’s pace", steps: 0.6 },
  rushed: { label: "Too fast", steps: 4 },
} as const;
type Pace = keyof typeof PACES;

/** A caption reads only while its product stands still. */
const readable = (away: number) =>
  Math.abs(away) < 0.5 ? 1 - ease(Math.abs(away), 0, 0.25) : 0;

/** The moving part stops at 0.7 of each step, before the caption comes. */
const place = (at: number) => Math.floor(at) + ease(at % 1, 0, 0.7);

function TryThePace() {
  const stage = useRef<HTMLDivElement>(null);
  const spring = useRef<Spring>({ speed: 0, value: 0 });
  const frame = useRef(0);
  const [goal, setGoal] = useState(0);
  const [pace, setPace] = useState<Pace>("calm");

  const draw = useCallback((at: number) => {
    const root = stage.current;
    if (!root) {
      return;
    }
    const x = place(at);
    root.style.setProperty("--at", x.toFixed(4));
    for (const [index, line] of [
      ...root.querySelectorAll<HTMLElement>("[data-line]"),
    ].entries()) {
      line.style.opacity = readable(at - index).toFixed(3);
    }
  }, []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      spring.current = { speed: 0, value: goal };
      draw(goal);
      return;
    }
    let last = performance.now();
    const tick = (now: number) => {
      const ms = Math.min(64, now - last);
      last = now;
      const next = follow(spring.current, goal, 8, ms);
      spring.current = held(spring.current, next, PACES[pace].steps, ms);
      const there = Math.abs(spring.current.value - goal) < 0.001;
      draw(there ? goal : spring.current.value);
      frame.current = there ? 0 : requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame.current);
  }, [goal, pace, draw]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <Button
          onClick={() => setGoal((now) => (now === LAST ? 0 : now + 1))}
          variant="outline"
        >
          Push once
        </Button>
        <SegmentedControl
          label="Speed of the scene"
          onChange={setPace}
          options={(Object.keys(PACES) as Pace[]).map((value) => ({
            label: PACES[value].label,
            value,
          }))}
          value={pace}
        />
      </div>
      <div
        className="bg-tint-peach text-tint-foreground relative h-72 overflow-hidden rounded-2xl [--slot:14rem]"
        ref={stage}
      >
        <ul className="absolute start-1/2 top-6 flex w-max translate-x-[calc((var(--at,0)+0.5)*var(--slot)*-1)]">
          {BELT.map((id) => (
            <li className="flex w-(--slot) justify-center" key={id}>
              <Image
                alt={GOODS[id].alt}
                height={176}
                src={goodImage(id)}
                width={176}
              />
            </li>
          ))}
        </ul>
        <div className="absolute inset-x-0 bottom-6 grid text-center">
          {BELT.map((id, index) => (
            <p
              className={cn(
                "font-display text-title-1 col-start-1 row-start-1 tabular-nums",
                index > 0 && "opacity-0"
              )}
              data-line
              key={id}
            >
              {GOODS[id].name}, {usd(GOODS[id].price, true)}
            </p>
          ))}
        </div>
      </div>
    </div>
  );
}

export function PacingSection() {
  return (
    <div className="flex flex-col gap-8">
      <TryThePace />
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Rule</TableHead>
            <TableHead>What it means</TableHead>
            <TableHead>Value</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {RULES.map(({ id, rule, value }) => (
            <TableRow key={id}>
              <TableCell>
                <span className="text-code font-mono whitespace-nowrap">
                  {id}
                </span>
              </TableCell>
              <TableCell className="min-w-64">{rule}</TableCell>
              <TableCell>
                <span className="text-muted-foreground tabular-nums">
                  {value}
                </span>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
