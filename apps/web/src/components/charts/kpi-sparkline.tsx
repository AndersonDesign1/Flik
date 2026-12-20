"use client";

import { extent } from "d3-array";
import { scaleLinear } from "d3-scale";
import { curveMonotoneX, line } from "d3-shape";
import { motion, useInView, useReducedMotion } from "motion/react";
import type { PointerEvent } from "react";
import { useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { CHART_EASE, CHART_MOTION } from "./motion";
import { nearestIndex } from "./scale";

interface KpiSparklineProps {
  className?: string;
  /** Delay before drawing, for a KPI strip's 40ms stagger. In seconds. */
  delay?: number;
  height?: number;
  /** Accessible name, such as "Revenue, last 30 days, up 12%". */
  label: string;
  /**
   * Scrubbing reports the point under the pointer, so the tile can show
   * that day's number. Null when the pointer leaves.
   */
  onScrub?: (index: number | null) => void;
  values: (number | null)[];
  width?: number;
}

const PAD = 2;

/** Scales and path for a sparkline; `empty` when there is no line to draw. */
function sparkLayout(values: (number | null)[], width: number, height: number) {
  const defined = values
    .map((v, i) => (v === null ? -1 : i))
    .filter((i) => i >= 0);
  const [low = 0, high = 0] = extent(values, (v) => v ?? undefined);
  const x = scaleLinear()
    .domain([0, Math.max(1, values.length - 1)])
    .range([PAD, width - PAD]);
  const y = scaleLinear()
    .domain([Math.min(0, low), high === low ? high + 1 : high])
    .range([height - PAD, PAD]);
  const path =
    line<number | null>()
      .defined((v) => v !== null)
      .x((_, i) => x(i))
      .y((v) => y(v as number))
      .curve(curveMonotoneX)(values) ?? "";
  return {
    defined,
    empty: defined.length < 2,
    flatY: y(high),
    level: high === low,
    path,
    x,
    y,
  };
}

/** The line, drawn once, or a flat line when there is nothing to draw. */
function SparkMark({
  delay,
  drawn,
  height,
  reduced,
  spark,
  width,
}: {
  delay: number;
  drawn: boolean;
  height: number;
  reduced: boolean;
  spark: ReturnType<typeof sparkLayout>;
  width: number;
}) {
  if (spark.empty || spark.level) {
    const flatY = spark.empty ? height - PAD : spark.flatY;
    return (
      <line
        stroke={spark.empty ? "var(--chart-bar)" : "var(--chart-2)"}
        strokeLinecap="round"
        strokeWidth={1.5}
        x1={PAD}
        x2={width - PAD}
        y1={flatY}
        y2={flatY}
      />
    );
  }
  return (
    <motion.path
      animate={{ pathLength: drawn ? 1 : 0 }}
      d={spark.path}
      fill="none"
      initial={{ pathLength: reduced ? 1 : 0 }}
      stroke="var(--chart-2)"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.5}
      transition={{
        delay: reduced ? 0 : delay,
        duration: reduced ? 0 : CHART_MOTION.reveal,
        ease: CHART_EASE.out,
      }}
    />
  );
}

/**
 * An 80 by 24 gray line that ends in a violet point. No axes and no
 * popup; the tile's number does the talking. Flat on the baseline when
 * there is nothing to draw.
 */
export function KpiSparkline({
  className,
  delay = 0,
  height = 24,
  label,
  onScrub,
  values,
  width = 80,
}: KpiSparklineProps) {
  const reduced = useReducedMotion() ?? false;
  const ref = useRef<SVGSVGElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });
  const [scrub, setScrub] = useState<number | null>(null);
  const spark = sparkLayout(values, width, height);
  const drawn = reduced || inView;
  const dotIndex = scrub ?? spark.defined.at(-1) ?? null;
  const dotValue = dotIndex === null ? null : values[dotIndex];

  const report = (index: number | null) => {
    setScrub(index);
    onScrub?.(index);
  };

  const onPointer = (event: PointerEvent<SVGSVGElement>) => {
    if (!onScrub || spark.empty) {
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    const hit = nearestIndex(
      spark.defined.map((i) => spark.x(i)),
      event.clientX - rect.left,
      width
    );
    report(hit === -1 ? null : spark.defined[hit]);
  };

  return (
    <svg
      aria-label={label}
      className={cn("shrink-0 overflow-visible", className)}
      height={height}
      onPointerLeave={() => (onScrub ? report(null) : undefined)}
      onPointerMove={onPointer}
      ref={ref}
      role="img"
      style={{ touchAction: "pan-y" }}
      width={width}
    >
      <SparkMark
        delay={delay}
        drawn={drawn}
        height={height}
        reduced={reduced}
        spark={spark}
        width={width}
      />
      {dotIndex === null || dotValue === null || spark.empty ? null : (
        <motion.circle
          animate={{ opacity: drawn ? 1 : 0 }}
          cx={spark.x(dotIndex)}
          cy={spark.level ? spark.flatY : spark.y(dotValue)}
          fill="var(--chart-1)"
          initial={{ opacity: reduced ? 1 : 0 }}
          r={2}
          transition={{
            delay: reduced || scrub !== null ? 0 : delay + CHART_MOTION.reveal,
            duration: CHART_MOTION.fade,
            ease: CHART_EASE.out,
          }}
        />
      )}
    </svg>
  );
}
