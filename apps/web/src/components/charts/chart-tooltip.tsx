"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { CHART_EASE, CHART_MOTION } from "./motion";

interface CrosshairProps {
  bottom: number;
  /** Where the dot sits; omit for a guide with no dot. */
  dotY?: number | null;
  top: number;
  visible: boolean;
  x: number;
}

/**
 * The vertical guide and the dot on the line. Both glide to the snapped
 * point in 100ms, so the readout feels like one instrument.
 */
export function Crosshair({ bottom, dotY, top, visible, x }: CrosshairProps) {
  const reduced = useReducedMotion() ?? false;
  const follow = reduced
    ? { duration: 0 }
    : { duration: CHART_MOTION.follow, ease: CHART_EASE.inOut };
  return (
    <AnimatePresence>
      {visible ? (
        <motion.g
          animate={{ opacity: 1 }}
          aria-hidden="true"
          exit={{
            opacity: 0,
            transition: {
              duration: CHART_MOTION.tooltipOut,
              ease: CHART_EASE.in,
            },
          }}
          initial={{ opacity: 0 }}
          pointerEvents="none"
          transition={{
            duration: CHART_MOTION.tooltipIn,
            ease: CHART_EASE.out,
          }}
        >
          <motion.line
            animate={{ x }}
            initial={{ x }}
            shapeRendering="crispEdges"
            stroke="var(--border-strong)"
            strokeWidth={1}
            transition={follow}
            x1={0}
            x2={0}
            y1={top}
            y2={bottom}
          />
          {dotY === null || dotY === undefined ? null : (
            <motion.circle
              animate={{ x, y: dotY }}
              cx={0}
              cy={0}
              fill="var(--chart-1)"
              initial={{ x, y: dotY }}
              r={4}
              stroke="var(--card)"
              strokeWidth={2}
              transition={follow}
            />
          )}
        </motion.g>
      ) : null}
    </AnimatePresence>
  );
}

interface ChartTooltipProps {
  children: ReactNode;
  /** Right edge of the plot; near it the tooltip moves to the guide's left. */
  plotRight: number;
  top: number;
  /** Light on areas, inverse on bars. */
  variant?: "light" | "inverse";
  visible: boolean;
  x: number;
}

const TOOLTIP_WIDTH = 168;
const TOOLTIP_GAP = 12;
/** How far the pointer must come back before the tooltip flips again. */
const FLIP_HYSTERESIS = 24;

/**
 * The chart's readout. It rides the top of the plot beside the guide,
 * follows it in 100ms and changes sides near the right edge.
 */
export function ChartTooltip({
  children,
  plotRight,
  top,
  variant = "light",
  visible,
  x,
}: ChartTooltipProps) {
  const reduced = useReducedMotion() ?? false;
  const [side, setSide] = useState<"right" | "left">("right");
  const flipAt = plotRight - TOOLTIP_WIDTH - TOOLTIP_GAP;
  let nextSide = side;
  if (side === "right" && x > flipAt) {
    nextSide = "left";
  } else if (side === "left" && x < flipAt - FLIP_HYSTERESIS) {
    nextSide = "right";
  }
  if (nextSide !== side) {
    setSide(nextSide);
  }
  const follow = reduced
    ? { duration: 0 }
    : { duration: CHART_MOTION.follow, ease: CHART_EASE.inOut };

  return (
    <AnimatePresence>
      {visible ? (
        <motion.div
          animate={{ opacity: 1, x }}
          aria-hidden="true"
          className="pointer-events-none absolute start-0"
          exit={{
            opacity: 0,
            transition: {
              duration: CHART_MOTION.tooltipOut,
              ease: CHART_EASE.in,
            },
          }}
          initial={{ opacity: 0, x }}
          style={{ top }}
          transition={{
            opacity: { duration: CHART_MOTION.tooltipIn, ease: CHART_EASE.out },
            x: follow,
          }}
        >
          <div
            className={cn(
              "flex flex-col gap-0.5 rounded-lg px-2.5 py-2 text-xs whitespace-nowrap shadow-lg transition-transform duration-200 ease-in-out",
              variant === "inverse"
                ? "bg-inverse text-inverse-foreground"
                : "border-border bg-card text-card-foreground border"
            )}
            style={{
              minWidth: variant === "inverse" ? undefined : TOOLTIP_WIDTH,
              transform:
                side === "left"
                  ? `translateX(calc(-100% - ${TOOLTIP_GAP}px))`
                  : `translateX(${TOOLTIP_GAP}px)`,
            }}
          >
            {children}
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

interface TooltipBodyProps {
  change?: string | null;
  changeUp?: boolean | null;
  compare?: string | null;
  label: string;
  note?: string | null;
  value: string;
  variant?: "light" | "inverse";
}

/** Date in mono, the value, then last period and its signed change. */
export function TooltipBody({
  change,
  changeUp,
  compare,
  label,
  note,
  value,
  variant = "light",
}: TooltipBodyProps) {
  const muted =
    variant === "inverse" ? "text-inverse-muted" : "text-muted-foreground";
  let changeTone = muted;
  if (changeUp === true) {
    changeTone =
      variant === "inverse" ? "text-inverse-foreground" : "text-success";
  } else if (changeUp === false) {
    changeTone =
      variant === "inverse" ? "text-inverse-foreground" : "text-danger";
  }
  return (
    <>
      <span className={cn("font-mono tabular-nums", muted)}>
        {label}
        {note ? ` · ${note}` : null}
      </span>
      <span className="text-sm font-semibold tabular-nums">{value}</span>
      {compare ? (
        <span className={cn("flex items-baseline gap-1.5 tabular-nums", muted)}>
          vs {compare}
          {change ? (
            <span className={cn("font-medium", changeTone)}>{change}</span>
          ) : null}
        </span>
      ) : null}
    </>
  );
}
