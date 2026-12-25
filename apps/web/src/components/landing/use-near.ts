"use client";

import type { RefObject } from "react";
import { useEffect, useState } from "react";

/**
 * Turns true once, when `scope` is about a screen away. For pictures that wait
 * off to the side of a scene: they load before it opens, not as they pass.
 */
export function useNear(scope: RefObject<HTMLElement | null>) {
  const [near, setNear] = useState(false);

  useEffect(() => {
    if (!scope.current) {
      return;
    }
    const sight = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          sight.disconnect();
          setNear(true);
        }
      },
      { rootMargin: "120% 0px" }
    );
    sight.observe(scope.current);
    return () => sight.disconnect();
  }, [scope]);

  return near;
}
