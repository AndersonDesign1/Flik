"use client";

import { useQuery } from "convex/react";
import Link from "next/link";
import { useRef } from "react";
import { DEPARTMENTS } from "@/components/browse/departments";
import { Prop } from "@/components/landing/prop";
import scene from "@/components/landing/scene.module.css";
import { ease, useSteps } from "@/components/landing/scroll";
import { Stops } from "@/components/landing/stops";
import { CATALOG_CATEGORIES } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import { api } from "../../../convex/_generated/api";
import styles from "./lift.module.css";

/** How far the hand swings to either side, in degrees: first floor to last. */
const SWING = 75;

/**
 * You arrive in a lift. One push of the scroll sends the hand round the dial
 * and the doors apart, and every category is a department on the other side.
 */
export function Lift() {
  const track = useRef<HTMLElement>(null);
  const doors = useRef<HTMLDivElement>(null);
  const dial = useRef<HTMLDivElement>(null);
  const hand = useRef<HTMLDivElement>(null);
  const closed = useRef(true);

  const go = useSteps(
    track,
    1,
    (at) => {
      if (!(doors.current && dial.current && hand.current)) {
        return;
      }
      const apart = ease(at, 0.42, 0.95);
      const [left, right] = doors.current.children;
      closed.current = apart < 1;
      doors.current.style.visibility = closed.current ? "" : "hidden";
      (left as HTMLElement).style.transform = `translateX(${-apart * 101}%)`;
      (right as HTMLElement).style.transform = `translateX(${apart * 101}%)`;
      hand.current.style.transform = `rotate(${(ease(at, 0, 0.36) * 2 - 1) * SWING}deg)`;
      dial.current.style.transform = `translate(-50%, ${-ease(at, 0.34, 0.66) * 150}%)`;
    },
    0.42
  );

  return (
    <section
      aria-labelledby="lift-title"
      className={cn(styles.track, "-mt-16")}
      data-screen
      ref={track}
    >
      <Stops steps={1} />
      {/* Links to the departments land here, with the doors open. */}
      <span className={styles.floor} id="departments" />
      <div className={styles.stage}>
        <div className={styles.doors} ref={doors}>
          <div className={styles.door}>
            <h1
              className={cn(scene.giant, styles.sign, "font-display")}
              id="lift-title"
            >
              <span>Which</span> <span>floor?</span>
            </h1>
          </div>
          {/* The same words on the other door, so they split where it opens. */}
          <div aria-hidden className={styles.door}>
            <p className={cn(scene.giant, styles.sign, "font-display")}>
              <span>Which</span> <span>floor?</span>
            </p>
          </div>
          <div aria-hidden className={styles.dial} ref={dial}>
            <Prop name="dial" preload sizes="(min-width: 1024px) 60vw, 100vw" />
            <div className={styles.hand} ref={hand}>
              <Prop name="needle" preload sizes="8vw" />
            </div>
          </div>
        </div>
        <Departments
          onReach={() => {
            // Reached with the keyboard, behind closed doors: open them.
            if (closed.current) {
              go(1);
            }
          }}
        />
      </div>
    </section>
  );
}

/** Six departments fill the window, each with how much is in it today. */
function Departments({ onReach }: { onReach: () => void }) {
  const catalog = useQuery(api.products.listCatalog, {});

  return (
    <ul className={styles.wall}>
      {CATALOG_CATEGORIES.map(({ name, slug }) => {
        const { ground, prop } = DEPARTMENTS[slug];
        return (
          <li key={slug}>
            <Link
              className={cn(
                styles.department,
                ground,
                "text-tint-foreground focus-visible:outline-ring gap-2 focus-visible:outline-2"
              )}
              href={`/categories/${slug}`}
              onFocus={onReach}
            >
              <h2 className={cn(scene.giant, styles.name, "font-display")}>
                {name}
              </h2>
              <p className="text-body-sm lg:text-body tabular-nums">
                {/* A category with no live products has no key. */}
                {catalog ? countLabel(catalog.counts[slug] ?? 0) : "…"}
              </p>
              <span aria-hidden className={styles.thing}>
                <Prop name={prop} sizes="(min-width: 1024px) 20vw, 40vw" />
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function countLabel(count: number): string {
  if (count === 0) {
    return "Nothing yet";
  }
  return `${count.toLocaleString()} ${count === 1 ? "product" : "products"}`;
}
