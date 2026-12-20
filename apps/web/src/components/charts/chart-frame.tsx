"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { useId } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CHART_EASE, CHART_MOTION } from "./motion";

export type ChartState = "loading" | "error" | "empty" | "ready";

interface ChartFrameProps {
  children?: ReactNode;
  className?: string;
  emptyAction?: ReactNode;
  emptyMessage?: string;
  errorMessage?: string;
  /**
   * The chart's full height, summary line included. Every state takes at
   * least this much; only a ready chart may grow past it.
   */
  height: number;
  onRetry?: () => void;
  state: ChartState;
}

/**
 * One box for every state of a chart. Loading, error, empty and ready all
 * render at the same height, so nothing below the chart moves.
 */
export function ChartFrame({
  children,
  className,
  emptyAction,
  emptyMessage = "Nothing to show for this period yet.",
  errorMessage = "This chart didn’t load.",
  height,
  onRetry,
  state,
}: ChartFrameProps) {
  const reduced = useReducedMotion() ?? false;

  return (
    <div
      aria-busy={state === "loading" || undefined}
      className={cn("relative w-full", className)}
      style={{
        height: state === "ready" ? undefined : height,
        minHeight: height,
      }}
    >
      <AnimatePresence initial={false}>
        {state === "loading" ? (
          <motion.div
            className="absolute inset-0"
            exit={{
              opacity: 0,
              transition: { duration: CHART_MOTION.fade, ease: CHART_EASE.in },
            }}
            key="loading"
          >
            <ChartSkeleton reduced={reduced} />
            <span className="sr-only">Loading chart…</span>
          </motion.div>
        ) : null}
      </AnimatePresence>
      {state === "error" ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
          <FlatBaseline />
          <p className="text-muted-foreground text-sm">{errorMessage}</p>
          {onRetry ? (
            <Button onClick={onRetry} size="sm" variant="outline">
              Retry
            </Button>
          ) : null}
        </div>
      ) : null}
      {state === "empty" ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
          <FlatBaseline />
          <p className="text-muted-foreground text-sm text-pretty">
            {emptyMessage}
          </p>
          {emptyAction}
        </div>
      ) : null}
      {state === "ready" ? children : null}
    </div>
  );
}

/** The flat line an empty or failed chart sits on. */
function FlatBaseline() {
  return (
    <svg
      aria-hidden="true"
      className="absolute inset-x-0 bottom-6 w-full"
      height={2}
      preserveAspectRatio="none"
      viewBox="0 0 100 2"
    >
      <line
        stroke="var(--chart-bar)"
        strokeWidth={2}
        vectorEffect="non-scaling-stroke"
        x1={0}
        x2={100}
        y1={1}
        y2={1}
      />
    </svg>
  );
}

const SKELETON_LINE =
  "M0 30 C 10 28, 16 20, 26 22 S 42 32, 52 24 S 70 10, 80 14 S 94 20, 100 12";

/** Two hairlines and a gray line with a highlight travelling along it. */
function ChartSkeleton({ reduced }: { reduced: boolean }) {
  const maskId = `chart-skeleton-${useId().replace(/:/gu, "")}`;
  return (
    <svg
      aria-hidden="true"
      className="size-full"
      preserveAspectRatio="none"
      viewBox="0 0 100 40"
    >
      <defs>
        <linearGradient id={`${maskId}-g`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="white" stopOpacity={0} />
          <stop offset="0.5" stopColor="white" stopOpacity={1} />
          <stop offset="1" stopColor="white" stopOpacity={0} />
        </linearGradient>
        <mask id={maskId}>
          {reduced ? null : (
            <motion.rect
              animate={{ x: [-30, 100] }}
              fill={`url(#${maskId}-g)`}
              height={40}
              initial={{ x: -30 }}
              transition={{
                duration: 2.2,
                ease: "linear",
                repeat: Number.POSITIVE_INFINITY,
              }}
              width={30}
              y={0}
            />
          )}
        </mask>
      </defs>
      {[13, 26].map((y) => (
        <line
          key={y}
          stroke="var(--border)"
          strokeWidth={1}
          vectorEffect="non-scaling-stroke"
          x1={0}
          x2={100}
          y1={y}
          y2={y}
        />
      ))}
      <path
        d={SKELETON_LINE}
        fill="none"
        stroke="var(--chart-bar)"
        strokeLinecap="round"
        strokeWidth={2}
        vectorEffect="non-scaling-stroke"
      />
      {reduced ? null : (
        <path
          d={SKELETON_LINE}
          fill="none"
          mask={`url(#${maskId})`}
          stroke="var(--muted-foreground)"
          strokeLinecap="round"
          strokeOpacity={0.35}
          strokeWidth={2}
          vectorEffect="non-scaling-stroke"
        />
      )}
    </svg>
  );
}
