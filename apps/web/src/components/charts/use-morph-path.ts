"use client";

import type { AnimationPlaybackControls } from "motion/react";
import { animate } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { PlotPoint } from "./morph";
import { alignPoints, interpolatePoints, sharesKeys } from "./morph";
import { CHART_EASE, CHART_MOTION } from "./motion";

export interface MorphOptions {
  /** Bars pass their baseline so new bars grow from it and old ones shrink to it. */
  baseline?: number;
  /**
   * Changes when the data changes. A new layout with the same key (a
   * resize) snaps instead of morphing, and a refetch that changed nothing
   * replays nothing.
   */
  dataKey: string;
  duration?: number;
  reduced: boolean;
  /** The x unit (day, month). When it changes the chart crossfades instead. */
  unit?: string;
}

/**
 * Moves a chart from what is on screen to its new layout. Points are
 * matched by key and resampled to the same positions, then tweened over
 * 450ms ease-in-out. A new x unit, no shared keys, reduced motion or more
 * than 500 marks skip the morph; `fade` then counts up so the chart can
 * crossfade.
 */
export function useMorphPath(target: PlotPoint[], options: MorphOptions) {
  const {
    baseline,
    dataKey,
    duration = CHART_MOTION.morph,
    reduced,
    unit,
  } = options;
  const [frame, setFrame] = useState<PlotPoint[] | null>(null);
  const [fade, setFade] = useState(0);
  const shown = useRef<PlotPoint[]>(target);
  const lastKey = useRef(dataKey);
  const lastUnit = useRef(unit);
  const controls = useRef<AnimationPlaybackControls | null>(null);

  useLayoutEffect(() => {
    const changed = lastKey.current !== dataKey;
    const unitChanged = lastUnit.current !== unit;
    lastKey.current = dataKey;
    lastUnit.current = unit;
    if (!changed) {
      if (!controls.current) {
        shown.current = target;
      }
      return;
    }
    const from = shown.current;
    controls.current?.stop();
    controls.current = null;

    const tooMany =
      Math.max(from.length, target.length) > CHART_MOTION.maxMarks;
    const crossfade = unitChanged || !sharesKeys(from, target);
    if (reduced || tooMany || from.length === 0 || crossfade) {
      shown.current = target;
      setFrame(null);
      if (crossfade && from.length > 0) {
        setFade((count) => count + 1);
      }
      return;
    }

    const aligned = alignPoints(from, target, { baseline });
    const first = interpolatePoints(aligned, 0);
    shown.current = first;
    setFrame(first);
    controls.current = animate(0, 1, {
      duration,
      ease: CHART_EASE.inOut,
      onUpdate: (t) => {
        const next = interpolatePoints(aligned, t);
        shown.current = next;
        setFrame(next);
      },
      onComplete: () => {
        controls.current = null;
        shown.current = target;
        setFrame(null);
      },
    });
  });

  useEffect(
    () => () => {
      controls.current?.stop();
    },
    []
  );

  return { fade, morphing: frame !== null, points: frame ?? target };
}
