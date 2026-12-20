"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { ChartValueKind } from "./format";
import { formatChartValue } from "./format";
import { CHART_EASE, CHART_MOTION } from "./motion";

/** Axis text: 11px mono in `muted-foreground`, tabular figures. */
export const AXIS_TEXT_CLASS = "fill-muted-foreground font-mono tabular-nums";
export const AXIS_FONT_SIZE = 11;

interface YAxisProps {
  kind?: ChartValueKind;
  /** Left edge of the plot; labels end 8px before it. */
  left: number;
  right: number;
  /** Bars carry no gridlines, only labels. */
  showLines?: boolean;
  ticks: number[];
  y: (value: number) => number;
}

/**
 * Compact y labels with hairline gridlines in `--border`. Ticks are keyed
 * by value, so ticks both scales share glide and the others crossfade.
 */
export function ChartYAxis({
  kind = "money",
  left,
  right,
  showLines = true,
  ticks,
  y,
}: YAxisProps) {
  const reduced = useReducedMotion() ?? false;
  const move = reduced
    ? { duration: 0 }
    : { duration: CHART_MOTION.morph, ease: CHART_EASE.inOut };
  return (
    <g>
      <AnimatePresence initial={false}>
        {ticks.map((tick) => (
          <motion.g
            animate={{ opacity: 1, y: y(tick) }}
            exit={{
              opacity: 0,
              transition: { duration: CHART_MOTION.fade, ease: CHART_EASE.in },
            }}
            initial={{ opacity: 0, y: y(tick) }}
            key={tick}
            transition={{
              opacity: { duration: CHART_MOTION.fade, ease: CHART_EASE.out },
              y: move,
            }}
          >
            {showLines ? (
              <line
                shapeRendering="crispEdges"
                stroke="var(--border)"
                strokeWidth={1}
                x1={left}
                x2={right}
                y1={0}
                y2={0}
              />
            ) : null}
            <text
              className={AXIS_TEXT_CLASS}
              dominantBaseline="middle"
              fontSize={AXIS_FONT_SIZE}
              textAnchor="end"
              x={left - 8}
              y={0}
            >
              {formatChartValue(tick, "axis", kind)}
            </text>
          </motion.g>
        ))}
      </AnimatePresence>
    </g>
  );
}

interface XAxisProps {
  /** Pixel x for each label index. */
  at: (index: number) => number;
  /** Lines anchor the first and last label to the plot's edges; bars centre them. */
  hugEdges?: boolean;
  indices: number[];
  labels: string[];
  y: number;
}

/** "Dec 6" labels every few points; the first and last hug the plot's edges. */
export function ChartXAxis({
  at,
  hugEdges = true,
  indices,
  labels,
  y,
}: XAxisProps) {
  const last = labels.length - 1;
  return (
    <g>
      {indices.map((index) => {
        let anchor: "start" | "middle" | "end" = "middle";
        if (hugEdges && indices.length > 1 && index === 0) {
          anchor = "start";
        } else if (hugEdges && indices.length > 1 && index === last) {
          anchor = "end";
        }
        return (
          <text
            className={AXIS_TEXT_CLASS}
            fontSize={AXIS_FONT_SIZE}
            key={`${index}-${labels[index]}`}
            textAnchor={anchor}
            x={at(index)}
            y={y}
          >
            {labels[index]}
          </text>
        );
      })}
    </g>
  );
}
