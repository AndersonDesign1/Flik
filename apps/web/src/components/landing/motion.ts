"use client";

import gsap from "gsap";
import type { RefObject } from "react";
import { useEffect, useState } from "react";

/**
 * The home page's motion, in one rule: scrolling picks the beat, the clock
 * plays it. Nothing important is tied to the exact scroll position, so a quick
 * flick can never land between two states or skip one.
 */

/** Curves for GSAP that match EASING in design-system.ts. */
export const EASE = {
  /** Things arriving or answering a press. */
  out: "power3.out",
  /** Things travelling from one place to another. */
  move: "power2.inOut",
  /** Things leaving. */
  in: "power2.in",
} as const;

const MOTION = "(prefers-reduced-motion: no-preference)";
/** The most a catch-up may take, however many beats were scrolled past. */
const CATCH_UP = 1.6;
const REWIND = 0.6;
const REWIND_SPEED = 2.2;

/** Seconds to play from one time to another: natural forward, brisk back. */
export function playTime(from: number, to: number, oneBeat: boolean) {
  const distance = Math.abs(to - from);
  if (to < from) {
    return Math.min(distance / REWIND_SPEED, REWIND);
  }
  return oneBeat ? distance : Math.min(distance, CATCH_UP);
}

/** Builds a timeline whose labels are the resting state at the end of each beat. */
export type BuildScene = (scope: HTMLElement) => gsap.core.Timeline;

/** How much of the stage must show before the first beat plays. */
const ON_STAGE = 0.75;
/** Seconds to finish a beat that was read past, before the next one plays. */
const FINISH = 0.35;

/** Where the reading line sits, from the top of the window (0 to 1). */
function readingLine(root: HTMLElement) {
  const line = getComputedStyle(root).getPropertyValue("--beat-line");
  return Number.parseFloat(line) || 0.6;
}

/** Plays a paused timeline to a time: what was missed quickly, then the beat. */
function playTo(
  timeline: gsap.core.Timeline,
  start: number,
  end: number,
  near: boolean
) {
  const now = timeline.time();
  const total = playTime(now, end, near);
  const behind = start - now;
  if (behind < 0.05) {
    return gsap.to(timeline, { duration: total, ease: "none", time: end });
  }
  const finish = Math.min(behind, FINISH);
  return gsap
    .timeline()
    .to(timeline, { duration: finish, ease: "power1.in", time: start })
    .to(timeline, {
      duration: near ? end - start : total - finish,
      ease: "none",
      time: end,
    });
}

/**
 * Drives one sticky scene from text that scrolls normally beside it.
 *
 * Inside `scope`, mark every text step with `data-beat="label"` and the sticky
 * picture with `data-stage`. The step on the reading line is the active one
 * (set `--beat-line` on the scope to move it, 0 to 1), and the timeline plays
 * through everything between where it is and that label. A new step can
 * interrupt at any time. With reduced motion the scene is simply shown at the
 * label. Returns -1 until a step has been read.
 *
 * `build` runs again when the stage changes size, so it can measure in pixels.
 */
export function useBeats(
  scope: RefObject<HTMLElement | null>,
  build: BuildScene
) {
  const [active, setActive] = useState(-1);

  useEffect(() => {
    const root = scope.current;
    const stage = root?.querySelector<HTMLElement>("[data-stage]");
    if (!(root && stage)) {
      return;
    }
    const steps = [...root.querySelectorAll<HTMLElement>("[data-beat]")];
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let current = -1;
    let ready = false;
    let scene: gsap.Context | undefined;
    let timeline = gsap.timeline({ paused: true });
    let playhead: gsap.core.Animation | undefined;
    let reading: IntersectionObserver | undefined;

    const timeOf = (index: number) =>
      timeline.labels[steps[index]?.dataset.beat ?? ""] ?? 0;

    const show = (index: number, near: boolean) => {
      playhead?.kill();
      const end = timeOf(index);
      if (still.matches) {
        timeline.time(end);
      } else if (ready) {
        playhead = playTo(timeline, timeOf(index - 1), end, near);
      }
    };

    const jump = (index: number) => {
      playhead?.kill();
      current = index;
      setActive(index);
      timeline.time(timeOf(index));
    };

    const read = (index: number) => {
      if (index !== current) {
        const near = Math.abs(index - current) <= 1;
        current = index;
        setActive(index);
        show(index, near);
      }
    };

    const set = () => {
      const at = timeline.time();
      playhead?.kill();
      scene?.revert();
      scene = gsap.context(() => {
        timeline = build(root).pause();
      }, root);
      timeline.time(at);
      if (current >= 0) {
        show(current, true);
      }

      reading?.disconnect();
      const line = readingLine(root);
      reading = new IntersectionObserver(
        () => {
          // The last step past the line, so a long throw can't jump over one.
          const height = window.innerHeight * line;
          const index = steps.findLastIndex(
            (step) => step.getBoundingClientRect().top <= height
          );
          // Thrown back above them all: the story is at its first step again.
          if (index >= 0 || current > 0) {
            read(Math.max(0, index));
          }
        },
        { rootMargin: `${-line * 100}% 0px ${(line - 1) * 100}% 0px` }
      );
      for (const step of steps) {
        reading.observe(step);
      }
    };

    // The first beat waits for the stage. Out of sight, the scene finishes at
    // once if it was scrolled past, and starts over if not.
    const visible = new IntersectionObserver(
      ([entry]) => {
        const passed = entry.boundingClientRect.top < 0;
        if (!entry.isIntersecting) {
          ready = false;
          jump(passed ? steps.length - 1 : -1);
        } else if (current < 0 && passed) {
          jump(steps.length - 1);
        }
        if (entry.intersectionRatio >= ON_STAGE && !ready) {
          ready = true;
          show(current, true);
        }
      },
      { threshold: [0, ON_STAGE] }
    );

    const size = new ResizeObserver(set);
    size.observe(stage);
    visible.observe(stage);
    still.addEventListener("change", set);

    return () => {
      reading?.disconnect();
      visible.disconnect();
      size.disconnect();
      still.removeEventListener("change", set);
      playhead?.kill();
      scene?.revert();
    };
  }, [scope, build]);

  return active;
}

/**
 * Plays a scene once when it comes into view, at its own pace to the end. The
 * markup must already be in the finished state, and `build` animates *from*
 * somewhere to it. Reduced motion and no script both leave it finished.
 * `inset` is how far up the window its top edge must come first (0 to 1).
 */
export function usePlayOnce(
  scope: RefObject<HTMLElement | null>,
  build: BuildScene,
  inset = 0.3
) {
  useEffect(() => {
    const root = scope.current;
    if (!root) {
      return;
    }
    const media = gsap.matchMedia(root);
    media.add(MOTION, () => {
      // Already read or on screen: leave it finished rather than replay it.
      if (root.getBoundingClientRect().top < window.innerHeight * 0.6) {
        return;
      }
      const timeline = build(root).pause(0);
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            timeline.play();
            observer.disconnect();
          }
        },
        { rootMargin: `0px 0px ${-inset * 100}% 0px` }
      );
      observer.observe(root);
      return () => observer.disconnect();
    });
    return () => media.revert();
  }, [scope, build, inset]);
}
