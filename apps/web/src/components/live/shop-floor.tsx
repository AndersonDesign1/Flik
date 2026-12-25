"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { DURATION, EASING } from "@/lib/design-system";
import { cn } from "@/lib/utils";
import { Pawn } from "./pawn";
import styles from "./shop-floor.module.css";
import type { Here, Visitor } from "./use-live-store";

const SPOTS = [
  { label: "Looking around", stage: "looking" },
  { label: "Something in their bag", stage: "cart" },
  { label: "At the checkout", stage: "checkout" },
] as const;

/** More than this and they'd stand on top of each other. */
const FITS = 9;
const WALK_S = 0.7;

function Crowd({ count, people }: { count: number; people: Visitor[] }) {
  const reduce = useReducedMotion();
  const shown = people.slice(0, FITS);
  const rest = count - shown.length;
  return (
    <div aria-hidden className={styles.crowd}>
      <AnimatePresence>
        {shown.map((person) => (
          <motion.div
            animate={{ opacity: 1, x: 0 }}
            className={styles.pawn}
            exit={{
              opacity: 0,
              transition: { duration: DURATION.normal, ease: EASING.in },
            }}
            initial={reduce ? { opacity: 0 } : { opacity: 0, x: -28 }}
            key={person.id}
            layout={reduce ? false : "position"}
            layoutId={reduce ? undefined : `visitor-${person.id}`}
            transition={{ duration: WALK_S, ease: EASING.outQuart }}
          >
            <Pawn
              carries={
                person.stage === "looking" ? null : person.product?.category
              }
              id={person.id}
            />
          </motion.div>
        ))}
      </AnimatePresence>
      {rest > 0 ? (
        <span className="text-body-sm hidden pb-3 font-medium tabular-nums sm:inline">
          and {rest} more
        </span>
      ) : null}
    </div>
  );
}

/**
 * The store as a floor you look at from the counter: everyone who's in it now,
 * standing where they are, from looking around to paying.
 */
export function ShopFloor({
  className,
  here,
}: {
  className?: string;
  here: Here;
}) {
  return (
    <ul className={cn(styles.floor, className)}>
      {SPOTS.map(({ label, stage }) => (
        <li key={stage}>
          <div className={styles.spot}>
            <p className={cn(styles.count, "font-display tabular-nums")}>
              {here.counts[stage]}
            </p>
            <Crowd
              count={here.counts[stage]}
              people={here.people.filter((person) => person.stage === stage)}
            />
            {stage === "checkout" ? (
              <span aria-hidden className={styles.counter} />
            ) : null}
          </div>
          <p
            className={cn(styles.edge, "text-body-sm sm:text-body font-medium")}
          >
            {label}
          </p>
        </li>
      ))}
    </ul>
  );
}
