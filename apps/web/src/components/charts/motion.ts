import { EASING } from "@/lib/design-system";

/** Chart timings from the design system's motion table, in seconds. */
export const CHART_MOTION = {
  /** Line or area first draw. */
  reveal: 0.45,
  /** The overview's featured chart may take longer. */
  revealHero: 0.7,
  /** Range change with points matched by date. */
  morph: 0.45,
  /** Bars growing from the baseline, and bars moving on a range change. */
  bars: 0.3,
  barStagger: 0.018,
  /** Crossfades, ghost line, skeleton hand-off, reduced-motion fades. */
  fade: 0.15,
  tooltipIn: 0.15,
  tooltipOut: 0.1,
  /** The tooltip following the pointer from point to point. */
  follow: 0.1,
  /** Above this many marks a chart skips motion. */
  maxMarks: 500,
} as const;

export const CHART_EASE = {
  out: EASING.outQuart,
  outExpo: EASING.outExpo,
  inOut: EASING.inOut,
  in: EASING.in,
} as const;
