"use client";

import { max } from "d3-array";
import { scaleLinear } from "d3-scale";
import { area, curveMonotoneX, line } from "d3-shape";
import {
  AnimatePresence,
  motion,
  useInView,
  useReducedMotion,
} from "motion/react";
import type { KeyboardEvent, PointerEvent } from "react";
import { useId, useState } from "react";
import { cn } from "@/lib/utils";
import { ChartXAxis, ChartYAxis } from "./chart-axis";
import { ChartSummary } from "./chart-summary";
import { ChartTooltip, Crosshair, TooltipBody } from "./chart-tooltip";
import type { ChartValueKind } from "./format";
import { formatChartValue } from "./format";
import { keyTarget } from "./keyboard";
import type { PlotPoint } from "./morph";
import { CHART_EASE, CHART_MOTION } from "./motion";
import { describeReadout, readout } from "./readout";
import { nearestIndex, xLabelIndices } from "./scale";
import type { ChartDatum } from "./types";
import { dataSignature } from "./types";
import { useChartSize } from "./use-chart-size";
import { useHeldYScale } from "./use-held-scale";
import { useMorphPath } from "./use-morph-path";

/** Centre-to-centre room between two date labels, in pixels. */
const X_LABEL_GAP = 64;
/**
 * Extra room beside the first and last date labels: they hug the plot's
 * edges, so they sit about half a label further in than a centred one.
 */
const X_LABEL_EDGE_GAP = 22;

interface TrendAreaProps {
  className?: string;
  /** What money values are in. Dollars unless it says otherwise. */
  currency?: string;
  data: ChartDatum[];
  height?: number;
  kind?: ChartValueKind;
  /** Accessible name, such as "Sales, last 12 months". */
  label: string;
  /** The last bucket is still open: its segment is dashed. */
  partialLast?: boolean;
  /** Shown in the tooltip for the open bucket. */
  partialNote?: string;
  /** Last period, matched to `data` by position. Drawn as a dashed gray line. */
  previous?: (number | null)[];
  /** "hero" draws in over 700ms instead of 450ms, for the overview chart. */
  reveal?: "default" | "hero";
  showSummary?: boolean;
  /** The x unit (day, month). A new unit crossfades instead of morphing. */
  unit?: string;
}

interface Plot {
  bottom: number;
  left: number;
  right: number;
  top: number;
}

const MARGIN = { top: 12, right: 12, bottom: 24, left: 48 };
const SPARSE_DOTS = 6;
const SNAP_DISTANCE = 40;

function linePath(points: PlotPoint[]) {
  return (
    line<PlotPoint>()
      .defined((p) => p.y !== null)
      .x((p) => p.x)
      .y((p) => p.y as number)
      .curve(curveMonotoneX)(points) ?? ""
  );
}

function areaPath(points: PlotPoint[], baseline: number) {
  return (
    area<PlotPoint>()
      .defined((p) => p.y !== null)
      .x((p) => p.x)
      .y0(baseline)
      .y1((p) => p.y as number)
      .curve(curveMonotoneX)(points) ?? ""
  );
}

/** Points with no defined neighbour; a line can't show them, so they get a dot. */
function isolated(points: PlotPoint[]) {
  return points.filter(
    (p, i) =>
      p.y !== null &&
      (points[i - 1]?.y ?? null) === null &&
      (points[i + 1]?.y ?? null) === null
  );
}

function definedIndices(values: (number | null)[]) {
  return values.map((v, i) => (v === null ? -1 : i)).filter((i) => i >= 0);
}

function layout(
  values: (number | null)[],
  keys: string[],
  xAt: (index: number) => number,
  y: (value: number) => number
): PlotPoint[] {
  return values.map((value, i) => ({
    key: keys[i],
    x: xAt(i),
    y: value === null ? null : y(value),
  }));
}

/** Which points get a dot: all of them when data is sparse, else lone ones. */
function dotsFor(points: PlotPoint[], count: number, definedCount: number) {
  if (count === 1 || definedCount <= SPARSE_DOTS) {
    return points.filter((p) => p.y !== null);
  }
  return isolated(points);
}

function revealDuration(reveal: "default" | "hero") {
  return reveal === "hero" ? CHART_MOTION.revealHero : CHART_MOTION.reveal;
}

/** Clip paths, the dotted fill and its fade. */
function TrendDefs({
  height,
  plot,
  reveal,
  revealed,
  skipMotion,
  splitX,
  uid,
  width,
}: {
  height: number;
  plot: Plot;
  reveal: "default" | "hero";
  revealed: boolean;
  skipMotion: boolean;
  splitX: number | null;
  uid: string;
  width: number;
}) {
  return (
    <defs>
      <clipPath id={`${uid}-plot`}>
        <rect
          height={height}
          width={plot.right - plot.left + 8}
          x={plot.left - 4}
          y={0}
        />
      </clipPath>
      <clipPath id={`${uid}-reveal`}>
        <motion.rect
          animate={{ scaleX: revealed ? 1 : 0 }}
          height={height}
          initial={{ scaleX: skipMotion ? 1 : 0 }}
          style={{ originX: 0 }}
          transition={{
            duration: skipMotion ? 0 : revealDuration(reveal),
            ease: CHART_EASE.out,
          }}
          width={width}
          x={0}
          y={0}
        />
      </clipPath>
      {splitX === null ? null : (
        <>
          <clipPath id={`${uid}-solid`}>
            <rect height={height} width={splitX} x={0} y={0} />
          </clipPath>
          <clipPath id={`${uid}-open`}>
            <rect
              height={height}
              width={Math.max(0, width - splitX)}
              x={splitX}
              y={0}
            />
          </clipPath>
        </>
      )}
      <pattern
        height={4}
        id={`${uid}-dots`}
        patternUnits="userSpaceOnUse"
        width={4}
      >
        <circle cx={1} cy={1} fill="var(--chart-1)" r={0.75} />
      </pattern>
      <linearGradient id={`${uid}-fade`} x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor="var(--chart-1)" stopOpacity={0.1} />
        <stop offset="1" stopColor="var(--chart-1)" stopOpacity={0} />
      </linearGradient>
      <linearGradient
        gradientUnits="userSpaceOnUse"
        id={`${uid}-dots-fade`}
        x1="0"
        x2="0"
        y1={plot.top}
        y2={plot.bottom}
      >
        <stop offset="0" stopColor="white" stopOpacity={0.8} />
        <stop offset="1" stopColor="white" stopOpacity={0} />
      </linearGradient>
      <mask id={`${uid}-dots-mask`}>
        <rect
          fill={`url(#${uid}-dots-fade)`}
          height={height}
          width={width}
          x={0}
          y={0}
        />
      </mask>
    </defs>
  );
}

/** The line, its fill, the open segment and the dots sparse data needs. */
function TrendSeries({
  dots,
  plot,
  points,
  single,
  splitX,
  uid,
}: {
  dots: PlotPoint[];
  plot: Plot;
  points: PlotPoint[];
  single: string | null;
  splitX: number | null;
  uid: string;
}) {
  const fill = areaPath(points, plot.bottom);
  const stroke = linePath(points);
  const only = single === null ? null : points[0];
  return (
    <>
      <path d={fill} fill={`url(#${uid}-fade)`} />
      <path
        d={fill}
        fill={`url(#${uid}-dots)`}
        mask={`url(#${uid}-dots-mask)`}
      />
      <path
        clipPath={splitX === null ? undefined : `url(#${uid}-solid)`}
        d={stroke}
        fill="none"
        stroke="var(--chart-1)"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
      />
      {splitX === null ? null : (
        <path
          clipPath={`url(#${uid}-open)`}
          d={stroke}
          fill="none"
          stroke="var(--chart-1)"
          strokeDasharray="4 4"
          strokeLinecap="round"
          strokeWidth={2}
        />
      )}
      {dots.map((p) => (
        <circle
          cx={p.x}
          cy={p.y ?? 0}
          fill="var(--chart-1)"
          key={p.key}
          r={only ? 4 : 3}
          stroke="var(--card)"
          strokeWidth={2}
        />
      ))}
      {only === null || only === undefined || only.y === null ? null : (
        <text
          className="fill-foreground font-medium tabular-nums"
          fontSize={12}
          textAnchor="middle"
          x={only.x}
          y={only.y - 12}
        >
          {single}
        </text>
      )}
    </>
  );
}

/** The dashed last-period line, faded in first. */
function GhostLine({
  points,
  revealed,
  skipMotion,
}: {
  points: PlotPoint[];
  revealed: boolean;
  skipMotion: boolean;
}) {
  return (
    <motion.path
      animate={{ opacity: revealed ? 1 : 0 }}
      d={linePath(points)}
      fill="none"
      initial={{ opacity: skipMotion ? 1 : 0 }}
      stroke="var(--chart-2)"
      strokeDasharray="4 4"
      strokeLinecap="round"
      strokeWidth={1.5}
      transition={{ duration: CHART_MOTION.fade, ease: CHART_EASE.out }}
    />
  );
}

/** Everything the chart derives from its data, before it is measured. */
function trendModel(
  data: ChartDatum[],
  previous: (number | null)[] | undefined,
  unit: string | undefined
) {
  const values = data.map((d) => d.value);
  const prevValues = previous ? data.map((_, i) => previous[i] ?? null) : null;
  const extra = prevValues ?? [];
  return {
    count: data.length,
    dataKey: `${unit ?? ""}~${dataSignature(data, extra)}`,
    dataMax: max([...values, ...extra], (v) => v ?? undefined) ?? 0,
    defined: definedIndices(values),
    keys: data.map((d) => d.key),
    labels: data.map((d) => d.label),
    prevValues,
    values,
  };
}

/** The plot box and the scales for a measured chart. */
function trendScales(
  count: number,
  width: number,
  height: number,
  top: number
) {
  const plot: Plot = {
    bottom: height - MARGIN.bottom,
    left: MARGIN.left,
    right: Math.max(MARGIN.left + 1, width - MARGIN.right),
    top: MARGIN.top,
  };
  const span = plot.right - plot.left;
  const xAt = (index: number) =>
    count <= 1
      ? plot.left + span / 2
      : plot.left + (index * span) / (count - 1);
  const y = scaleLinear().domain([0, top]).range([plot.bottom, plot.top]);
  return { plot, xAt, y: (value: number) => y(value) };
}

/** Where the open last segment starts, when the last bucket is still open. */
function splitXFor(points: PlotPoint[], keys: string[], partialLast: boolean) {
  if (!partialLast || keys.length < 2) {
    return null;
  }
  return pointByKey(points, keys.at(-2))?.x ?? null;
}

function pointByKey(points: PlotPoint[], key: string | null | undefined) {
  if (key === null || key === undefined) {
    return null;
  }
  return points.find((p) => p.key === key) ?? null;
}

interface ScrubSurfaceProps {
  label: string;
  last: number | null;
  max: number;
  now: number;
  onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => void;
  onPointer: (event: PointerEvent<HTMLDivElement>) => void;
  onShow: (index: number | null) => void;
  text: string;
}

/**
 * The whole plot as one slider: the pointer snaps to the nearest point,
 * arrow keys step, Home and End jump, Escape hides the readout.
 */
function ScrubSurface({
  label,
  last,
  max: maxIndex,
  now,
  onKeyDown,
  onPointer,
  onShow,
  text,
}: ScrubSurfaceProps) {
  return (
    <div
      aria-label={label}
      aria-orientation="horizontal"
      aria-valuemax={maxIndex}
      aria-valuemin={0}
      aria-valuenow={now}
      aria-valuetext={text}
      className="focus-visible:ring-ring absolute inset-0 rounded-md outline-none focus-visible:ring-2"
      onBlur={() => onShow(null)}
      onFocus={() => onShow(last)}
      onKeyDown={onKeyDown}
      onPointerDown={onPointer}
      onPointerLeave={() => onShow(null)}
      onPointerMove={onPointer}
      role="slider"
      style={{ touchAction: "pan-y" }}
      tabIndex={0}
    />
  );
}

/**
 * This period as a 2px violet line over a dotted fill, last period as a
 * dashed gray line, with a crosshair that snaps to the nearest point.
 * Draws in once, morphs on a range change and reads out with the keyboard.
 */
export function TrendArea({
  className,
  currency,
  data,
  height = 180,
  kind = "money",
  label,
  partialLast = false,
  partialNote = "So far today",
  previous,
  reveal = "default",
  showSummary = true,
  unit,
}: TrendAreaProps) {
  const reduced = useReducedMotion() ?? false;
  const { ref, width } = useChartSize();
  const inView = useInView(ref, { once: true, amount: 0.2 });
  const uid = useId().replace(/:/gu, "");
  const [active, setActive] = useState<number | null>(null);

  const model = trendModel(data, previous, unit);
  const { count, dataKey, defined, keys, prevValues, values } = model;
  const spec = useHeldYScale(dataKey, model.dataMax);
  const { plot, xAt, y } = trendScales(count, width, height, spec.max);
  const measured = width > 0;
  const morph = { dataKey, reduced, unit };
  const main = useMorphPath(
    measured ? layout(values, keys, xAt, y) : [],
    morph
  );
  const ghost = useMorphPath(
    measured && prevValues ? layout(prevValues, keys, xAt, y) : [],
    morph
  );
  const { points } = main;

  const splitX = splitXFor(points, keys, partialLast);
  const skipMotion = reduced || count > CHART_MOTION.maxMarks;
  const revealed = skipMotion || inView;
  const activePoint = pointByKey(points, active === null ? null : keys[active]);
  const last = defined.at(-1) ?? null;
  const current = active ?? last ?? 0;

  const readoutAt = (index: number) =>
    readout(data[index], {
      currency,
      kind,
      note: partialLast && index === count - 1 ? partialNote : null,
      previous: prevValues?.[index] ?? null,
    });

  const onPointer = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const hit = nearestIndex(
      defined.map((i) => xAt(i)),
      event.clientX - rect.left,
      SNAP_DISTANCE
    );
    setActive(hit === -1 ? null : defined[hit]);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const next = keyTarget(event.key, active, defined);
    if (next !== undefined) {
      event.preventDefault();
      setActive(next);
    }
  };

  const single =
    count === 1 ? formatChartValue(values[0], "full", kind, currency) : null;

  const chart = (
    <>
      <svg
        aria-hidden="true"
        className="absolute inset-0 overflow-visible"
        height={height}
        width={width}
      >
        <TrendDefs
          height={height}
          plot={plot}
          reveal={reveal}
          revealed={revealed}
          skipMotion={skipMotion}
          splitX={splitX}
          uid={uid}
          width={width}
        />
        <ChartYAxis
          currency={currency}
          kind={kind}
          left={plot.left}
          right={plot.right}
          ticks={spec.ticks}
          y={y}
        />
        <g clipPath={`url(#${uid}-plot)`}>
          {prevValues ? (
            <GhostLine
              points={ghost.points}
              revealed={revealed}
              skipMotion={skipMotion}
            />
          ) : null}
          <g clipPath={`url(#${uid}-reveal)`}>
            <AnimatePresence initial={false}>
              <motion.g
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                initial={{ opacity: 0 }}
                key={main.fade}
                transition={{
                  duration: CHART_MOTION.fade,
                  ease: CHART_EASE.out,
                }}
              >
                <TrendSeries
                  dots={dotsFor(points, count, defined.length)}
                  plot={plot}
                  points={points}
                  single={single}
                  splitX={splitX}
                  uid={uid}
                />
              </motion.g>
            </AnimatePresence>
          </g>
        </g>
        <Crosshair
          bottom={plot.bottom}
          dotY={activePoint?.y}
          top={plot.top}
          visible={activePoint !== null}
          x={activePoint?.x ?? 0}
        />
        <ChartXAxis
          at={xAt}
          indices={xLabelIndices(
            count,
            plot.right - plot.left,
            X_LABEL_GAP,
            X_LABEL_EDGE_GAP
          )}
          labels={model.labels}
          y={height - 6}
        />
      </svg>
      <ChartTooltip
        plotLeft={plot.left}
        plotRight={plot.right}
        top={plot.top}
        visible={activePoint !== null}
        x={activePoint?.x ?? 0}
      >
        {active === null ? null : <TooltipBody {...readoutAt(active)} />}
      </ChartTooltip>
      <ScrubSurface
        label={label}
        last={last}
        max={Math.max(0, count - 1)}
        now={current}
        onKeyDown={onKeyDown}
        onPointer={onPointer}
        onShow={setActive}
        text={count > 0 ? describeReadout(readoutAt(current)) : "No data"}
      />
    </>
  );

  return (
    <div className={cn("flex w-full flex-col gap-2", className)}>
      <div className="relative w-full" ref={ref} style={{ height }}>
        {measured ? chart : null}
      </div>
      {showSummary ? (
        <ChartSummary
          currency={currency}
          dataKey={dataKey}
          kind={kind}
          labels={model.labels}
          values={values}
        />
      ) : null}
    </div>
  );
}
