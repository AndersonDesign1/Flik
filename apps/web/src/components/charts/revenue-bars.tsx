"use client";

import { max } from "d3-array";
import type { ScaleBand } from "d3-scale";
import { scaleBand, scaleLinear } from "d3-scale";
import { motion, useInView, useReducedMotion } from "motion/react";
import type { KeyboardEvent, PointerEvent } from "react";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ChartXAxis, ChartYAxis } from "./chart-axis";
import { ChartSummary } from "./chart-summary";
import { ChartTooltip, TooltipBody } from "./chart-tooltip";
import type { ChartValueKind } from "./format";
import { formatChartValue } from "./format";
import type { PlotPoint } from "./morph";
import { CHART_EASE, CHART_MOTION } from "./motion";
import { xLabelIndices } from "./scale";
import { barPath, barTop } from "./shapes";
import type { ChartDatum } from "./types";
import { dataSignature } from "./types";
import { useChartSize } from "./use-chart-size";
import { useHeldYScale } from "./use-held-scale";
import { useMorphPath } from "./use-morph-path";

interface RevenueBarsProps {
  className?: string;
  data: ChartDatum[];
  height?: number;
  /** The bar drawn in violet. Defaults to the last one. */
  highlight?: number;
  kind?: ChartValueKind;
  /** Accessible name, such as "Daily sales, last 30 days". */
  label: string;
  /** Called with the index of a bar that was pinned, or null when unpinned. */
  onSelect?: (index: number | null) => void;
  /** The last bucket is still open: its bar is hatched. */
  partialLast?: boolean;
  partialNote?: string;
  showSummary?: boolean;
  unit?: string;
}

interface BarLook {
  count: number;
  partialLast: boolean;
  picked: number;
  shown: number | null;
  uid: string;
}

const MARGIN = { top: 8, right: 4, bottom: 24, left: 48 };

/**
 * Today's open bar is hatched; the picked bar is violet; a hovered one gray.
 * An empty open bar is a plain stub, since a 2px hatch reads as a glitch.
 */
function barFill(index: number | undefined, look: BarLook, empty: boolean) {
  if (index === undefined) {
    return "var(--chart-bar)";
  }
  if (look.partialLast && index === look.count - 1 && !empty) {
    return `url(#${look.uid}-hatch)`;
  }
  if (index === look.picked) {
    return "var(--chart-1)";
  }
  if (index === look.shown) {
    return "var(--chart-2)";
  }
  return "var(--chart-bar)";
}

/** Where a key press moves focus among the bars, or undefined. */
export function barKeyTarget(key: string, index: number, count: number) {
  const moves: Record<string, number> = {
    ArrowLeft: index - 1,
    ArrowRight: index + 1,
    End: count - 1,
    Home: 0,
  };
  const next = moves[key];
  return next === undefined
    ? undefined
    : Math.min(count - 1, Math.max(0, next));
}

/** The band scale, value scale and plot edges for a measured chart. */
function barLayout(
  data: ChartDatum[],
  width: number,
  height: number,
  top: number
) {
  const plotLeft = MARGIN.left;
  const plotRight = Math.max(plotLeft + 1, width - MARGIN.right);
  const plotTop = MARGIN.top;
  const baseline = height - MARGIN.bottom;
  const band: ScaleBand<string> = scaleBand<string>()
    .domain(data.map((d) => d.key))
    .range([plotLeft, plotRight])
    .paddingInner(data.length > 40 ? 0.15 : 0.25)
    .paddingOuter(0.1);
  const barWidth = band.bandwidth();
  const scale = scaleLinear().domain([0, top]).range([baseline, plotTop]);
  return {
    band,
    barWidth,
    baseline,
    center: (key: string) => (band(key) ?? 0) + barWidth / 2,
    plotLeft,
    plotRight,
    plotTop,
    y: (value: number) => scale(value),
  };
}

function findPoint(points: PlotPoint[], key: string | undefined) {
  return points.find((p) => p.key === key) ?? null;
}

interface BarButtonsProps {
  baseline: number;
  center: (index: number) => number;
  keys: string[];
  label: string;
  nameFor: (index: number) => string;
  onBlur: () => void;
  onFocus: (index: number) => void;
  onKeyDown: (event: KeyboardEvent<HTMLButtonElement>, index: number) => void;
  onToggle: (index: number) => void;
  pinned: number | null;
  stepWidth: number;
  tabStop: number;
  top: number;
}

/**
 * One button per bar, each a full-height column so the whole plot is the
 * target. Only one is in the tab order; arrow keys move between them.
 */
function BarButtons({
  baseline,
  center,
  keys,
  label,
  nameFor,
  onBlur,
  onFocus,
  onKeyDown,
  onToggle,
  pinned,
  stepWidth,
  tabStop,
  top,
}: BarButtonsProps) {
  return (
    <fieldset className="absolute inset-0 m-0 min-w-0 border-0 p-0">
      <legend className="sr-only">{label}</legend>
      {keys.map((key, index) => (
        <Button
          aria-label={nameFor(index)}
          aria-pressed={pinned === index}
          className="pointer-events-none absolute"
          key={key}
          onBlur={onBlur}
          onClick={() => onToggle(index)}
          onFocus={() => onFocus(index)}
          onKeyDown={(event) => onKeyDown(event, index)}
          size="icon"
          style={{
            height: baseline - top,
            insetInlineStart: center(index) - stepWidth / 2,
            top,
            touchAction: "pan-y",
            width: stepWidth,
          }}
          tabIndex={index === tabStop ? 0 : -1}
          type="button"
          variant="link"
          whileTap={undefined}
        />
      ))}
    </fieldset>
  );
}

function HatchPattern({ uid }: { uid: string }) {
  return (
    <defs>
      <pattern
        height={6}
        id={`${uid}-hatch`}
        patternTransform="rotate(45)"
        patternUnits="userSpaceOnUse"
        width={6}
      >
        <rect fill="var(--brand-soft)" height={6} width={6} />
        <line
          stroke="var(--chart-1)"
          strokeWidth={2}
          x1={0}
          x2={0}
          y1={0}
          y2={6}
        />
      </pattern>
    </defs>
  );
}

/** The bars. Each grows from the baseline once, 18ms after the one before. */
function BarMarks({
  barWidth,
  baseline,
  grown,
  indexOf,
  look,
  points,
  skipMotion,
}: {
  barWidth: number;
  baseline: number;
  grown: boolean;
  indexOf: Map<string, number>;
  look: BarLook;
  points: PlotPoint[];
  skipMotion: boolean;
}) {
  return (
    <>
      {points.map((p) => {
        if (p.y === null) {
          return null;
        }
        const index = indexOf.get(p.key);
        return (
          <motion.path
            animate={{ scaleY: grown ? 1 : 0 }}
            d={barPath(
              p.x - barWidth / 2,
              barTop(p.y, baseline),
              barWidth,
              baseline
            )}
            fill={barFill(index, look, baseline - p.y < 1)}
            initial={{ scaleY: skipMotion ? 1 : 0 }}
            key={p.key}
            style={{ originY: 1 }}
            transition={{
              delay: skipMotion ? 0 : (index ?? 0) * CHART_MOTION.barStagger,
              duration: skipMotion ? 0 : CHART_MOTION.bars,
              ease: CHART_EASE.out,
            }}
          />
        );
      })}
    </>
  );
}

/**
 * Gray bars with one violet bar, a full-height column on hover and a
 * hatched bar for today. Each bar is a button; arrow keys move between
 * them and a click pins the highlight. Bars grow once, then only move.
 */
export function RevenueBars({
  className,
  data,
  height = 180,
  highlight,
  kind = "money",
  label,
  onSelect,
  partialLast = false,
  partialNote = "So far today",
  showSummary = true,
  unit,
}: RevenueBarsProps) {
  const reduced = useReducedMotion() ?? false;
  const { ref, width } = useChartSize();
  const inView = useInView(ref, { once: true, amount: 0.2 });
  const uid = useId().replace(/:/gu, "");
  const [hovered, setHovered] = useState<number | null>(null);
  const [pinned, setPinned] = useState<number | null>(null);
  const [focusIndex, setFocusIndex] = useState<number | null>(null);

  const count = data.length;
  const values = data.map((d) => d.value);
  const labels = data.map((d) => d.label);
  const dataKey = `${unit ?? ""}~${dataSignature(data)}`;
  const spec = useHeldYScale(dataKey, max(values, (v) => v ?? undefined) ?? 0);

  const { band, baseline, barWidth, center, plotLeft, plotRight, plotTop, y } =
    barLayout(data, width, height, spec.max);
  const stepWidth = band.step();

  const measured = width > 0;
  const { points } = useMorphPath(
    measured
      ? data.map((d) => ({
          key: d.key,
          x: center(d.key),
          y: d.value === null ? null : y(Math.max(0, d.value)),
        }))
      : [],
    { baseline, dataKey, duration: CHART_MOTION.bars, reduced, unit }
  );

  const shown = hovered ?? focusIndex;
  const look: BarLook = {
    count,
    partialLast,
    picked: pinned ?? highlight ?? count - 1,
    shown,
    uid,
  };
  const skipMotion = reduced || count > CHART_MOTION.maxMarks;
  const shownPoint =
    shown === null ? null : findPoint(points, data[shown]?.key);
  const isOpen = (index: number) => partialLast && index === count - 1;

  const nameFor = (index: number) => {
    const note = isOpen(index) ? `, ${partialNote.toLowerCase()}` : "";
    return `${data[index].label}: ${formatChartValue(data[index].value, "full", kind)}${note}`;
  };

  const onKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    if (event.key === "Escape") {
      setFocusIndex(null);
      event.currentTarget.blur();
      return;
    }
    const next = barKeyTarget(event.key, index, count);
    if (next !== undefined) {
      event.preventDefault();
      setFocusIndex(next);
      event.currentTarget.parentElement
        ?.querySelectorAll<HTMLButtonElement>("button")
        [next]?.focus();
    }
  };

  const nearestBar = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - box.left + plotLeft;
    let best: number | null = null;
    let bestDistance = Number.POSITIVE_INFINITY;
    for (let index = 0; index < count; index += 1) {
      const distance = Math.abs(center(data[index].key) - x);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = index;
      }
    }
    return best;
  };

  const toggle = (index: number) => {
    const next = pinned === index ? null : index;
    setPinned(next);
    onSelect?.(next);
  };

  return (
    <div className={cn("flex w-full flex-col gap-2", className)}>
      <div className="relative w-full" ref={ref} style={{ height }}>
        {measured ? (
          <>
            <svg
              aria-hidden="true"
              className="absolute inset-0"
              height={height}
              width={width}
            >
              <HatchPattern uid={uid} />
              {shownPoint ? (
                <rect
                  fill="var(--muted)"
                  height={baseline - plotTop}
                  rx={4}
                  width={stepWidth}
                  x={shownPoint.x - stepWidth / 2}
                  y={plotTop}
                />
              ) : null}
              <ChartYAxis
                kind={kind}
                left={plotLeft}
                right={plotRight}
                showLines={false}
                ticks={spec.ticks}
                y={(v) => y(v)}
              />
              <BarMarks
                barWidth={barWidth}
                baseline={baseline}
                grown={skipMotion || inView}
                indexOf={new Map(data.map((d, i) => [d.key, i]))}
                look={look}
                points={points}
                skipMotion={skipMotion}
              />
              <ChartXAxis
                at={(index) => center(data[index].key)}
                hugEdges={false}
                indices={xLabelIndices(count, plotRight - plotLeft, 56)}
                labels={labels}
                maxX={width}
                minX={plotLeft}
                y={height - 6}
              />
            </svg>

            <ChartTooltip
              plotLeft={plotLeft}
              plotRight={plotRight}
              top={plotTop}
              variant="inverse"
              visible={shownPoint !== null}
              x={(shownPoint?.x ?? 0) + stepWidth / 2 - 8}
            >
              {shown === null ? null : (
                <TooltipBody
                  label={data[shown].label}
                  note={isOpen(shown) ? partialNote : null}
                  value={formatChartValue(data[shown].value, "full", kind)}
                  variant="inverse"
                />
              )}
            </ChartTooltip>

            {/* Pointer and touch pick the nearest bar anywhere on the plot,
                so thin bars stay easy to hit. The buttons below serve the
                keyboard and screen readers. */}
            <div
              aria-hidden="true"
              className="absolute"
              onPointerLeave={() => setHovered(null)}
              onPointerMove={(event) => setHovered(nearestBar(event))}
              onPointerUp={(event) => {
                const index = nearestBar(event);
                if (index !== null) {
                  toggle(index);
                }
              }}
              style={{
                height: baseline - plotTop,
                insetInlineStart: plotLeft,
                top: plotTop,
                touchAction: "pan-y",
                width: plotRight - plotLeft,
              }}
            />
            <BarButtons
              baseline={baseline}
              center={(index) => center(data[index].key)}
              keys={data.map((d) => d.key)}
              label={label}
              nameFor={nameFor}
              onBlur={() => setFocusIndex(null)}
              onFocus={setFocusIndex}
              onKeyDown={onKeyDown}
              onToggle={toggle}
              pinned={pinned}
              stepWidth={stepWidth}
              tabStop={focusIndex ?? look.picked}
              top={plotTop}
            />
          </>
        ) : null}
      </div>
      {showSummary ? (
        <ChartSummary
          dataKey={dataKey}
          kind={kind}
          labels={labels}
          values={values}
        />
      ) : null}
    </div>
  );
}
