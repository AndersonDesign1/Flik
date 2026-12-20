"use client";

import { useState } from "react";
import type { YScaleSpec } from "./scale";
import { holdYScale, niceYScale } from "./scale";

/**
 * The y domain for a chart. It is recomputed only when the data changes,
 * and holds while the new data still fits, so small changes move only the
 * marks and not the axis.
 */
export function useHeldYScale(dataKey: string, dataMax: number) {
  const [held, setHeld] = useState<{ key: string; spec: YScaleSpec }>(() => ({
    key: dataKey,
    spec: niceYScale(dataMax),
  }));
  if (held.key !== dataKey) {
    setHeld({ key: dataKey, spec: holdYScale(dataMax, held.spec) });
  }
  return held.key === dataKey ? held.spec : niceYScale(dataMax);
}
