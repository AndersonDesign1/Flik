"use client";

import type { RefObject } from "react";
import { useCallback, useEffect, useEffectEvent } from "react";

/**
 * Scroll-led motion for the home page. The scroll moves the picture directly,
 * through a soft spring, so it is never behind the reader and never waits for
 * them. When the scroll stops halfway, the move finishes itself.
 */

/** A critically damped spring: it follows closely and never overshoots. */
export interface Spring {
  speed: number;
  value: number;
}

/** Moves a spring on by `ms`. `pull` is its stiffness, per second. */
export function follow(spring: Spring, to: number, pull: number, ms: number) {
  const t = ms / 1000;
  const away = spring.value - to;
  const drift = spring.speed + pull * away;
  const fade = Math.exp(-pull * t);
  return {
    speed: (spring.speed - pull * drift * t) * fade,
    value: to + (away + drift * t) * fade,
  };
}

/** Past this much of a step, stopping carries on to the end of it. */
const BEGUN = 0.06;

/**
 * Where to come to rest once the scroll stops: the end of the step that has
 * begun, in the direction the reader was going.
 */
export function restOf(raw: number, forward: boolean) {
  const near = Math.round(raw);
  if (Math.abs(raw - near) < BEGUN) {
    return near;
  }
  return forward ? Math.ceil(raw) : Math.floor(raw);
}

/** Holds still at both ends of a step and eases between them. */
export function ease(u: number, from = 0, to = 1) {
  const t = Math.min(1, Math.max(0, (u - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

const FOLLOW = 16;
const FINISH = 8;
const IDLE = 110;
const STILL = 0.0005;
/** Steps per second, unless the scene says otherwise. */
const PACE = 0.8;

/** Keeps a spring to a top speed, so it never rushes. */
export function held(from: Spring, next: Spring, most: number, ms: number) {
  const far = (most * ms) / 1000;
  const by = next.value - from.value;
  return Math.abs(by) <= far
    ? next
    : { speed: Math.sign(by) * most, value: from.value + Math.sign(by) * far };
}

/** More than a step behind, the picture hurries to catch up. */
const behind = (steps: number) => Math.max(1, Math.abs(steps) * 1.5);

/** How far apart the track's stops are, in pixels. */
const stepOf = (root: HTMLElement) =>
  root.querySelector<HTMLElement>("[data-stop]")?.offsetTop ||
  window.innerHeight;

const calm = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Runs `frame` while something moves, and only while `root` is near. */
function loop(root: HTMLElement, frame: (ms: number) => boolean) {
  let id = 0;
  let last = 0;
  let near = false;
  const tick = (now: number) => {
    const ms = Math.min(64, now - last);
    last = now;
    id = frame(ms) && near ? requestAnimationFrame(tick) : 0;
  };
  const wake = () => {
    if (!id && near) {
      last = performance.now() - 16;
      id = requestAnimationFrame(tick);
    }
  };
  const sight = new IntersectionObserver(
    ([entry]) => {
      near = entry.isIntersecting;
      // Once more on the way out, so it's left at the right end.
      frame(Number.POSITIVE_INFINITY);
      wake();
    },
    { rootMargin: "20% 0px" }
  );
  sight.observe(root);
  window.addEventListener("scroll", wake, { passive: true });
  window.addEventListener("resize", wake);
  return () => {
    cancelAnimationFrame(id);
    sight.disconnect();
    window.removeEventListener("scroll", wake);
    window.removeEventListener("resize", wake);
  };
}

/**
 * Turns a tall track with a sticky stage inside into steps, as far apart as its
 * `Stops`. `draw` gets where the reader is, from 0 to `steps`; whole numbers
 * are places to rest. `pace` is how many steps the picture may play in a
 * second: a hard flick moves the page faster than the eye can follow, but not
 * what's on the stage. With reduced motion it only ever gets whole numbers.
 * Returns a function that scrolls to a step.
 */
export function useSteps(
  track: RefObject<HTMLElement | null>,
  steps: number,
  draw: (at: number) => void,
  pace = PACE
) {
  const onDraw = useEffectEvent(draw);

  useEffect(() => {
    const root = track.current;
    if (!root) {
      return;
    }
    let spring: Spring = { speed: 0, value: 0 };
    let raw = 0;
    let forward = true;
    let moved = 0;
    let drawn = -1;

    /** Where the scroll is, in steps. Notes which way it went, and when. */
    const read = () => {
      const now = Math.min(
        steps,
        Math.max(0, -root.getBoundingClientRect().top / stepOf(root))
      );
      if (Math.abs(now - raw) > STILL) {
        forward = now > raw;
        raw = now;
        moved = performance.now();
      }
    };

    const put = (value: number) => {
      if (value !== drawn) {
        drawn = value;
        onDraw(value);
      }
    };
    /** Already finished ahead of the scroll: the scroll catches up with it. */
    const isAhead = (rest: number) =>
      Math.abs(rest - raw) < 1 &&
      (forward ? spring.value > raw : spring.value < raw);

    return loop(root, (ms) => {
      read();
      if (calm() || ms === Number.POSITIVE_INFINITY) {
        spring = { speed: 0, value: calm() ? Math.round(raw) : raw };
        put(spring.value);
        return !calm();
      }
      const rest = restOf(raw, forward);
      const idle = performance.now() - moved > IDLE;
      const next =
        idle || isAhead(rest)
          ? follow(spring, rest, FINISH, ms)
          : follow(spring, raw, FOLLOW, ms);
      spring = held(spring, next, pace * behind(raw - spring.value), ms);
      if (Math.abs(spring.value - rest) < STILL && idle) {
        spring = { speed: 0, value: rest };
        put(rest);
        return false;
      }
      put(Math.min(steps, Math.max(0, spring.value)));
      return true;
    });
  }, [track, steps, pace]);

  return useCallback(
    (step: number) => {
      const root = track.current;
      if (root) {
        window.scrollTo({
          behavior: calm() ? "auto" : "smooth",
          top:
            window.scrollY +
            root.getBoundingClientRect().top +
            stepOf(root) * step,
        });
      }
    },
    [track]
  );
}

/**
 * For things in the normal flow: `draw` gets how far `scope` has come through
 * the window, from 0 (its top edge enters at the bottom) to 1 (its bottom edge
 * leaves at the top), softened. Only for decoration: at any value the content
 * must be complete and readable. Does nothing with reduced motion.
 */
export function useDrift(
  scope: RefObject<HTMLElement | null>,
  draw: (at: number) => void
) {
  const onDraw = useEffectEvent(draw);

  useEffect(() => {
    const root = scope.current;
    if (!root || calm()) {
      return;
    }
    let spring: Spring | undefined;
    return loop(root, (ms) => {
      const { height, top } = root.getBoundingClientRect();
      const view = window.innerHeight;
      const to = Math.min(1, Math.max(0, (view - top) / (view + height)));
      spring =
        spring && ms !== Number.POSITIVE_INFINITY
          ? follow(spring, to, FOLLOW, ms)
          : { speed: 0, value: to };
      onDraw(spring.value);
      return Math.abs(spring.value - to) > STILL;
    });
  }, [scope]);
}
