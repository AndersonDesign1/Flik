"use client";

import { extent } from "d3-array";
import { scaleLinear } from "d3-scale";
import { curveMonotoneX, line } from "d3-shape";
import { motion, useInView, useReducedMotion } from "motion/react";
import type { KeyboardEvent, PointerEvent } from "react";
import { useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { keyTarget } from "./keyboard";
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
  /** What a screen reader hears for a point while scrubbing, like "Dec 6: $338.00". */
  valueText?: (index: number) => string;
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

interface SparkDotProps {
  delay: number;
  dotIndex: number | null;
  dotValue: number | null | undefined;
  drawn: boolean;
  reduced: boolean;
  scrubbing: boolean;
  spark: ReturnType<typeof sparkLayout>;
}

/** The violet end point, or the scrubbed point while scrubbing. */
function SparkDot({
  delay,
  dotIndex,
  dotValue,
  drawn,
  reduced,
  scrubbing,
  spark,
}: SparkDotProps) {
  if (
    dotIndex === null ||
    dotValue === null ||
    dotValue === undefined ||
    spark.empty
  ) {
    return null;
  }
  return (
    <motion.circle
      animate={{ opacity: drawn ? 1 : 0 }}
      cx={spark.x(dotIndex)}
      cy={spark.level ? spark.flatY : spark.y(dotValue)}
      fill="var(--chart-1)"
      initial={{ opacity: reduced ? 1 : 0 }}
      r={2}
      transition={{
        delay: reduced || scrubbing ? 0 : delay + CHART_MOTION.reveal,
        duration: CHART_MOTION.fade,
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
  valueText,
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

  const scrubbable = Boolean(onScrub) && !spark.empty;
  const lastIndex = spark.defined.length - 1;
  const position = scrub === null ? lastIndex : spark.defined.indexOf(scrub);

  const onPointer = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const hit = nearestIndex(
      spark.defined.map((i) => spark.x(i)),
      event.clientX - rect.left,
      width
    );
    report(hit === -1 ? null : spark.defined[hit]);
  };

  // Arrow keys, Home and End scrub the line like a pointer does; Escape
  // gives the tile back its own number.
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const next = keyTarget(event.key, scrub, spark.defined);
    if (next === undefined) {
      return;
    }
    event.preventDefault();
    report(next);
  };

  const art = (
    <svg
      aria-hidden={scrubbable ? true : undefined}
      aria-label={scrubbable ? undefined : label}
      className={cn(
        "shrink-0 overflow-visible",
        scrubbable ? undefined : className
      )}
      height={height}
      ref={ref}
      role={scrubbable ? undefined : "img"}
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
      <SparkDot
        delay={delay}
        dotIndex={dotIndex}
        dotValue={dotValue}
        drawn={drawn}
        reduced={reduced}
        scrubbing={scrub !== null}
        spark={spark}
      />
    </svg>
  );

  if (!scrubbable) {
    return art;
  }

  const readout =
    dotIndex === null
      ? undefined
      : (valueText?.(dotIndex) ?? String(values[dotIndex] ?? ""));

  return (
    <div
      aria-label={label}
      aria-valuemax={lastIndex}
      aria-valuemin={0}
      aria-valuenow={position}
      aria-valuetext={readout}
      className={cn(
        "focus-visible:ring-ring inline-flex shrink-0 rounded-sm outline-none focus-visible:ring-2",
        className
      )}
      onBlur={() => report(null)}
      onKeyDown={onKeyDown}
      onPointerLeave={() => report(null)}
      onPointerMove={onPointer}
      role="slider"
      style={{ touchAction: "pan-y" }}
      tabIndex={0}
    >
      {art}
    </div>
  );
}
