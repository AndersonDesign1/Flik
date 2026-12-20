"use client";

import { arc, pie } from "d3-shape";
import { animate, motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ChartValueKind } from "./format";
import { formatChartValue } from "./format";
import { CHART_EASE, CHART_MOTION } from "./motion";

export type RingTone = "success" | "info" | "warning" | "danger";

export interface RingSegment {
  /** Money for the legend and centre, in major units. */
  amount: number;
  key: string;
  label: string;
  tone: RingTone;
  /** What the angle shows, such as the number of payouts. */
  value: number;
}

interface PayoutRingProps {
  amountKind?: ChartValueKind;
  centerLabel: string;
  /** In major units. */
  centerValue: number;
  className?: string;
  /** Accessible name, such as "Payouts by status". */
  label: string;
  segments: RingSegment[];
  size?: number;
}

const TONE_COLOR: Record<RingTone, string> = {
  danger: "var(--danger)",
  info: "var(--info)",
  success: "var(--success)",
  warning: "var(--warning)",
};

const THICKNESS = 12;
const GAP_PX = 2;
const MIN_DEGREES = 1;
const TAU = Math.PI * 2;

/** Segments big enough to draw: under 1° they stay in the legend only. */
export function drawableSegments<T extends { value: number }>(segments: T[]) {
  const total = segments.reduce((sum, s) => sum + Math.max(0, s.value), 0);
  if (total === 0) {
    return [];
  }
  return segments.filter((s) => (s.value / total) * 360 >= MIN_DEGREES);
}

/**
 * A 12px status ring with 2px gaps and the money on its way in the
 * centre. It sweeps in from 12 o'clock once; hovering a part or its legend
 * row fades the rest to 30%.
 */
export function PayoutRing({
  amountKind = "money",
  centerLabel,
  centerValue,
  className,
  label,
  segments,
  size = 160,
}: PayoutRingProps) {
  const reduced = useReducedMotion() ?? false;
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.3 });
  const [sweep, setSweep] = useState(reduced ? 1 : 0);
  const [hovered, setHovered] = useState<string | null>(null);
  const [pinned, setPinned] = useState<string | null>(null);

  useEffect(() => {
    if (reduced) {
      setSweep(1);
      return;
    }
    if (!inView) {
      return;
    }
    const controls = animate(0, 1, {
      duration: CHART_MOTION.reveal,
      ease: CHART_EASE.outExpo,
      onUpdate: setSweep,
    });
    return () => controls.stop();
  }, [inView, reduced]);

  const outer = size / 2 - 2;
  const inner = outer - THICKNESS;
  const drawable = drawableSegments(segments);
  const arcs = pie<RingSegment>()
    .value((s) => s.value)
    .sort(null)
    .padAngle(GAP_PX / ((outer + inner) / 2))(drawable);
  const sweepEnd = sweep * TAU;
  const focus = hovered ?? pinned;
  const focused = focus ? segments.find((s) => s.key === focus) : undefined;
  const total = segments.reduce((sum, s) => sum + s.value, 0);

  return (
    <div
      className={cn("flex flex-wrap items-center gap-6", className)}
      ref={ref}
    >
      <div className="relative shrink-0" style={{ height: size, width: size }}>
        <svg
          aria-label={label}
          height={size}
          role="img"
          viewBox={`${-size / 2} ${-size / 2} ${size} ${size}`}
          width={size}
        >
          <circle
            fill="none"
            r={outer - THICKNESS / 2}
            stroke="var(--chart-bar)"
            strokeOpacity={total === 0 ? 1 : 0}
            strokeWidth={THICKNESS}
          />
          {arcs.map((slice) => {
            if (slice.startAngle >= sweepEnd) {
              return null;
            }
            const grow = focus === slice.data.key ? 2 : 0;
            const d =
              arc<unknown>()
                .innerRadius(inner)
                .outerRadius(outer + grow)
                .cornerRadius(1)
                .padAngle(slice.padAngle)({
                startAngle: slice.startAngle,
                endAngle: Math.min(slice.endAngle, sweepEnd),
              }) ?? "";
            return (
              <motion.path
                animate={{
                  opacity: focus !== null && focus !== slice.data.key ? 0.3 : 1,
                }}
                d={d}
                fill={TONE_COLOR[slice.data.tone]}
                key={slice.data.key}
                onPointerEnter={() => setHovered(slice.data.key)}
                onPointerLeave={() => setHovered(null)}
                transition={{
                  duration: CHART_MOTION.fade,
                  ease: CHART_EASE.out,
                }}
              />
            );
          })}
        </svg>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-0.5"
        >
          <span className="text-foreground text-lg font-semibold tracking-tight tabular-nums">
            {formatChartValue(
              focused?.amount ?? centerValue,
              "axis",
              amountKind
            )}
          </span>
          <span className="text-muted-foreground text-xs">
            {focused?.label ?? centerLabel}
          </span>
        </div>
      </div>
      <ul className="flex min-w-0 flex-col gap-1">
        {segments.map((segment) => (
          <li key={segment.key}>
            <Button
              animate={{
                opacity: focus !== null && focus !== segment.key ? 0.3 : 1,
              }}
              aria-label={`${segment.label}: ${segment.value.toLocaleString("en-US")} ${segment.value === 1 ? "payout" : "payouts"}, ${formatChartValue(segment.amount, "full", amountKind)}`}
              aria-pressed={pinned === segment.key}
              className="w-full justify-start"
              onBlur={() => setHovered(null)}
              onClick={() =>
                setPinned((current) =>
                  current === segment.key ? null : segment.key
                )
              }
              onFocus={() => setHovered(segment.key)}
              onPointerEnter={() => setHovered(segment.key)}
              onPointerLeave={() => setHovered(null)}
              size="sm"
              transition={{ duration: CHART_MOTION.fade, ease: CHART_EASE.out }}
              type="button"
              variant="ghost"
            >
              <span
                aria-hidden="true"
                className="size-2.5 shrink-0 rounded-sm"
                style={{ background: TONE_COLOR[segment.tone] }}
              />
              <span className="text-muted-foreground font-normal">
                {segment.label}
              </span>
              <span className="text-foreground ms-auto ps-3 tabular-nums">
                {segment.value.toLocaleString("en-US")}
              </span>
              <span className="text-muted-foreground w-14 text-end font-normal tabular-nums">
                {formatChartValue(segment.amount, "axis", amountKind)}
              </span>
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
