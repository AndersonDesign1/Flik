"use client";

import { useEffect } from "react";
import type { Push } from "@/components/landing/gesture";
import { pushed, QUIET, stopPast } from "@/components/landing/gesture";
import type { Spring } from "@/components/landing/scroll";
import { follow } from "@/components/landing/scroll";

/** How fast the page may travel, in windows per second. */
const PACE = 1.05;
const PULL = 11;
/** This near its stop, in windows, the page is ready for the next push. */
const READY = 0.3;
/** Less than this is a hand resting on the wheel, and is taken back. */
const TOUCHED = 24;
const LINE = 32;
/** The keys that scroll, and which way. */
const KEYS: Record<string, -1 | 1> = {
  " ": 1,
  ArrowDown: 1,
  ArrowUp: -1,
  PageDown: 1,
  PageUp: -1,
};

/** Everywhere the page can rest, from the top, and the last scroll position. */
function survey() {
  const view = window.innerHeight;
  const end = document.documentElement.scrollHeight - view;
  /** Sections taller than the window, where the reader stops at will. */
  const open: [number, number][] = [];
  const stops = [end];
  for (const place of document.querySelectorAll<HTMLElement>(
    "[data-screen], [data-stop]"
  )) {
    const top = place.getBoundingClientRect().top + window.scrollY;
    stops.push(top);
    const foot = top + place.offsetHeight - view;
    if (foot > top + 2 && !place.querySelector("[data-stop]")) {
      stops.push(foot);
      open.push([top, foot]);
    }
  }
  return {
    end,
    open,
    stops: stops.filter((stop) => stop <= end).sort((a, b) => a - b),
    view,
  };
}

/** A shortcut, or a key meant for the field or button that has focus. */
function isOther(event: KeyboardEvent) {
  return (
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.defaultPrevented ||
    isTaken(event.target) ||
    (event.target instanceof Element &&
      event.target.closest(
        "input, textarea, select, button, a, [role=radio]"
      ) !== null)
  );
}

/** Whether something under the pointer scrolls by itself, or the page can't. */
function isTaken(target: EventTarget | null) {
  const page = [document.documentElement, document.body];
  if (page.some((root) => getComputedStyle(root).overflowY === "hidden")) {
    return true;
  }
  let node = target instanceof Element ? target : null;
  while (node && !page.includes(node as HTMLElement)) {
    if (
      node.scrollHeight > node.clientHeight + 1 &&
      ["auto", "scroll"].includes(getComputedStyle(node).overflowY)
    ) {
      return true;
    }
    node = node.parentElement;
  }
  return false;
}

/**
 * Paces the page: one push of the wheel, trackpad or a key moves it to the
 * next stop and no further, however hard the push, so nothing is ever skipped.
 * The page starts moving at once and comes to rest softly. The scrollbar,
 * links, Home, End and find in page work as always. Fingers get the browser's
 * own snapping, and with reduced motion all of this is off.
 */
export function Screens() {
  useEffect(() => {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const coarse = window.matchMedia("(pointer: coarse)");
    let map = survey();
    let push: Push | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let frame = 0;
    /** Since when the page has been at rest. */
    let rested = 0;
    let from = window.scrollY;
    let to = from;
    let limit = from;

    const isBusy = () =>
      frame > 0 && Math.abs(limit - window.scrollY) > map.view * READY;

    const stop = () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      frame = 0;
      push = undefined;
    };

    const glide = () => {
      if (frame || Math.abs(window.scrollY - to) < 1) {
        return;
      }
      let spring: Spring = { speed: 0, value: window.scrollY };
      let goal = spring.value;
      let put = spring.value;
      let last = performance.now();
      const tick = (now: number) => {
        // The scrollbar or a link has taken over.
        if (Math.abs(window.scrollY - put) > 2) {
          stop();
          return;
        }
        const ms = Math.min(64, now - last);
        last = now;
        const most = (map.view * PACE * ms) / 1000;
        goal += Math.min(most, Math.max(-most, to - goal));
        spring = follow(spring, goal, PULL, ms);
        const there = Math.abs(spring.value - to) < 0.5;
        put = there ? to : spring.value;
        window.scrollTo({ behavior: "instant", top: put });
        frame = there ? 0 : requestAnimationFrame(tick);
        rested = now;
      };
      frame = requestAnimationFrame(tick);
    };

    /** A new move, from where the page is or is about to be. */
    const begin = (way: -1 | 1) => {
      map = survey();
      from = frame ? to : window.scrollY;
      to = from;
      limit = stopPast(map.stops, from, way) ?? (way > 0 ? map.end : 0);
    };

    /** The hand has let go: on to the stop, or back if it hardly moved. */
    const finish = () => {
      if (map.open.some(([top, foot]) => to > top && to < foot)) {
        return;
      }
      to = Math.abs(to - from) < TOUCHED ? from : limit;
      glide();
    };

    const onWheel = (event: WheelEvent) => {
      const { ctrlKey, deltaMode, deltaX, deltaY, shiftKey } = event;
      if (
        calm.matches ||
        coarse.matches ||
        ctrlKey ||
        shiftKey ||
        event.defaultPrevented ||
        Math.abs(deltaY) <= Math.abs(deltaX) ||
        isTaken(event.target)
      ) {
        return;
      }
      event.preventDefault();
      const delta = deltaY * [1, LINE, window.innerHeight][deltaMode];
      const now = performance.now();
      const next = pushed(push, delta, now, {
        busy: isBusy(),
        held: frame ? 0 : now - rested,
      });
      if (next !== push) {
        begin(next.way);
        push = next;
      }
      to =
        next.way > 0
          ? Math.min(limit, to + delta)
          : Math.max(limit, to + delta);
      glide();
      clearTimeout(timer);
      timer = setTimeout(finish, QUIET);
    };

    const onKey = (event: KeyboardEvent) => {
      const down = KEYS[event.key];
      if (!down || calm.matches || isOther(event)) {
        return;
      }
      const way = event.key === " " && event.shiftKey ? -1 : down;
      if (
        (frame && event.repeat) ||
        (isBusy() && way === Math.sign(to - from))
      ) {
        event.preventDefault();
        return;
      }
      begin(way);
      // Inside a section taller than the window the browser does this better.
      if (Math.abs(limit - from) > map.view + 2) {
        stop();
        return;
      }
      event.preventDefault();
      // One press is one stop, however long the key is held.
      if (event.repeat) {
        return;
      }
      clearTimeout(timer);
      to = limit;
      glide();
    };

    const onPress = (event: PointerEvent) => {
      if (frame && event.pointerType !== "touch") {
        stop();
      }
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPress, { passive: true });
    window.addEventListener("touchstart", stop, { passive: true });
    return () => {
      stop();
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPress);
      window.removeEventListener("touchstart", stop);
    };
  }, []);

  // Without scripts nothing plays, so no scene is taller than its one screen.
  return (
    <noscript>
      <style>
        {
          ":has(>[data-stop]){height:auto!important}:has(>[data-stop])+*{margin-top:0!important}[data-stop]{display:none}"
        }
      </style>
    </noscript>
  );
}
