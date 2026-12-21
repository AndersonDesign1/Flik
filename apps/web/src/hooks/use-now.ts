"use client";

import { useEffect, useState } from "react";

/**
 * The current time, refreshed every `intervalMs` while the component is
 * mounted, so "5 min ago" and "last 30 days" don't freeze on an open page.
 */
export function useNow(intervalMs = 60_000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(timer);
  }, [intervalMs]);
  return now;
}
