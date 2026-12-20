"use client";

import { useEffect, useRef, useState } from "react";

export interface ChartSize {
  height: number;
  width: number;
}

/**
 * Measures an element with a ResizeObserver. The size is zero until the
 * first measurement, so charts draw only once they know their width.
 */
export function useChartSize<T extends HTMLElement = HTMLDivElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState<ChartSize>({ height: 0, width: 0 });

  useEffect(() => {
    const element = ref.current;
    if (!element) {
      return;
    }
    const update = (width: number, height: number) => {
      setSize((current) =>
        Math.abs(current.width - width) < 0.5 &&
        Math.abs(current.height - height) < 0.5
          ? current
          : { height, width }
      );
    };
    const rect = element.getBoundingClientRect();
    update(rect.width, rect.height);
    const observer = new ResizeObserver((entries) => {
      const [entry] = entries;
      if (entry) {
        update(entry.contentRect.width, entry.contentRect.height);
      }
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return { ref, ...size };
}
