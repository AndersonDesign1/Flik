"use client";

import type { RefObject } from "react";
import { useEffect, useEffectEvent, useRef } from "react";

/** Time between two compartments that come into view together. */
const APART = 420;
/** How much must show: of the compartment, or of the window if that's shorter. */
const SEEN = 0.6;
const STEPS = Array.from({ length: 21 }, (_, step) => step / 20);
let free = 0;

type Ready = [root: HTMLElement, play: () => void];
let ready: Ready[] = [];

/** Observers report in any order, so a moment's worth is put in page order. */
const line = (next: Ready) => {
  ready.push(next);
  if (ready.length > 1) {
    return;
  }
  setTimeout(() => {
    const all = ready.toSorted(([a], [b]) =>
      a.compareDocumentPosition(b) === Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1
    );
    ready = [];
    for (const [, play] of all) {
      const now = performance.now();
      const start = Math.max(now + 120, free);
      free = start + APART;
      setTimeout(play, start - now);
    }
  });
};

const calm = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

interface Turn {
  /** Another finished state to come from. Runs while it's still out of sight. */
  before?: () => void;
  /** The one small thing it does when it's seen. */
  play: () => void;
}

/**
 * Lets a compartment do its one thing, once, when most of it is in view. Those
 * that come in together go one after the other, in the order they're in the
 * page. `before` and `play` both leave it complete, so a scroll can stop
 * anywhere. Call the returned function when somebody uses the compartment: from
 * then on it's theirs.
 */
export function useTurn(
  scope: RefObject<HTMLElement | null>,
  { before, play }: Turn
) {
  const taken = useRef(false);
  const onBefore = useEffectEvent(() => before?.());
  const onPlay = useEffectEvent(() => {
    if (!taken.current) {
      taken.current = true;
      play();
    }
  });

  useEffect(() => {
    const root = scope.current;
    if (
      !root ||
      calm() ||
      root.getBoundingClientRect().top < window.innerHeight * 0.6
    ) {
      return;
    }
    onBefore();
    let live = true;
    const seen = new IntersectionObserver(
      (entries) => {
        const last = entries.at(-1);
        if (!last) {
          return;
        }
        const { boundingClientRect, intersectionRect } = last;
        const passed = boundingClientRect.bottom < 0;
        const most = Math.min(boundingClientRect.height, window.innerHeight);
        if (!passed && intersectionRect.height < most * SEEN) {
          return;
        }
        seen.disconnect();
        const run = () => live && onPlay();
        if (passed) {
          run();
        } else {
          line([root, run]);
        }
      },
      { threshold: STEPS }
    );
    seen.observe(root);
    return () => {
      live = false;
      seen.disconnect();
    };
  }, [scope]);

  return () => {
    taken.current = true;
  };
}

/** Plays a small movement that ends where it began. A new one replaces it. */
export function act(
  element: Element | null | undefined,
  frames: Keyframe[],
  options: KeyframeAnimationOptions
) {
  if (!element || calm()) {
    return;
  }
  for (const running of element.getAnimations()) {
    if (running.id === "act") {
      running.cancel();
    }
  }
  element.animate(frames, { id: "act", ...options });
}

/** Two small swings, for something that hangs. */
export const SWING: Keyframe[] = [
  { easing: "ease-out", rotate: "0deg" },
  { easing: "ease-in-out", offset: 0.25, rotate: "-3deg" },
  { easing: "ease-in-out", offset: 0.6, rotate: "1.5deg" },
  { rotate: "0deg" },
];
