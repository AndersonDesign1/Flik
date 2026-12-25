"use client";

import { useQueries } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useMemo, useState } from "react";
import { useNow } from "@/hooks/use-now";
import { api } from "../../../convex/_generated/api";

/** How often to ask again, so people who left drop out. */
const TICK_MS = 15_000;

export type Here = NonNullable<FunctionReturnType<typeof api.live.here>>;
export type Today = NonNullable<FunctionReturnType<typeof api.live.today>>;
export type Visitor = Here["people"][number];

/** Keeps the last answer on screen while the next one is on its way. */
function useHeld<T>(value: T | Error | null | undefined) {
  const [held, setHeld] = useState<T>();
  if (value && !(value instanceof Error) && value !== held) {
    setHeld(value);
    return value;
  }
  return held;
}

/** The signed-in seller's store as it is right now, kept live by Convex. */
export function useLiveStore() {
  const now = useNow(TICK_MS);
  const tick = Math.floor(now / TICK_MS);
  const dayStart = new Date(now).setHours(0, 0, 0, 0);
  // Asked for this way, a failure comes back as a value instead of taking
  // the whole page down with it.
  const results = useQueries(
    useMemo(
      () => ({
        here: { args: { tick }, query: api.live.here },
        today: { args: { dayStart }, query: api.live.today },
      }),
      [dayStart, tick]
    )
  );
  const here = useHeld<Here>(results.here);
  const today = useHeld<Today>(results.today);
  return {
    failed: results.here instanceof Error && !here,
    here,
    now,
    today,
  };
}
