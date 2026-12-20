"use client";

import { motion, useReducedMotion } from "motion/react";

const LOOP = {
  duration: 1.4,
  repeat: Number.POSITIVE_INFINITY,
  ease: "easeInOut",
} as const;

/**
 * The mark as a loader: the front card flicks away, the back card steps up
 * and a new card settles in. Holds still when Reduce Motion is on.
 */
export function FlikLoader({
  label = "Loading",
  size = 40,
}: {
  label?: string;
  size?: number;
}) {
  const reduce = useReducedMotion();
  return (
    <svg
      aria-label={label}
      height={size}
      role="img"
      viewBox="0 0 64 64"
      width={size}
    >
      <motion.rect
        animate={reduce ? undefined : { x: [0, 0, 4, 0], y: [0, 0, -3, 0] }}
        className="fill-logo-back"
        height="32"
        rx="6"
        transition={{ ...LOOP, times: [0, 0.4, 0.7, 1] }}
        width="24"
        x="8"
        y="22"
      />
      <motion.rect
        animate={
          reduce
            ? undefined
            : {
                rotate: [12, 34, 0, 12],
                x: [0, 10, -18, 0],
                y: [0, -6, 12, 0],
                opacity: [1, 0, 0, 1],
              }
        }
        className="fill-logo-front stroke-background"
        height="32"
        initial={{ rotate: 12 }}
        rx="6"
        strokeWidth="3"
        style={{ transformBox: "fill-box", transformOrigin: "0% 100%" }}
        transition={{ ...LOOP, times: [0, 0.45, 0.46, 1] }}
        width="24"
        x="26"
        y="10"
      />
    </svg>
  );
}
