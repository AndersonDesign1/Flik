"use client";

import { useEffect } from "react";
import type { Spring } from "@/components/landing/scroll";
import { follow } from "@/components/landing/scroll";
import { settleAt } from "@/components/landing/settle";

const IDLE = 140;
const PULL = 11;
/** The keys that scroll, and which way. */
const KEYS: Record<string, boolean> = {
  " ": true,
  ArrowDown: true,
  ArrowUp: false,
  PageDown: true,
  PageUp: false,
};
const FIELD = "input, textarea, select";

/**
 * Lines the page up with a whole screen once a scroll stops between two. Any
 * new input takes over at once. It keeps out of the way of everything that
 * isn't a wheel, a finger or a key: the scrollbar, links, find in page. With
 * reduced motion it does nothing.
 */
export function Screens() {
  useEffect(() => {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer: ReturnType<typeof setTimeout> | undefined;
    let frame = 0;
    /** Where the page last stood still. */
    let rest = window.scrollY;
    /** Whether the reader is the one moving it, and which way they're going. */
    let moving = false;
    let forward = true;
    let held = false;

    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };

    const glide = (to: number) => {
      let spring: Spring = { speed: 0, value: window.scrollY };
      let last = performance.now();
      const tick = (now: number) => {
        spring = follow(spring, to, PULL, Math.min(64, now - last));
        last = now;
        const there = Math.abs(spring.value - to) < 0.5;
        window.scrollTo({
          behavior: "instant",
          top: there ? to : spring.value,
        });
        frame = there ? 0 : requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    };

    const settle = () => {
      if (held || frame) {
        return;
      }
      const y = window.scrollY;
      const travel = Math.abs(y - rest);
      const mine = moving && travel > 1;
      rest = y;
      moving = false;
      if (!mine || calm.matches) {
        return;
      }
      const edges = [
        ...document.querySelectorAll("[data-screen], body footer"),
      ].map((screen) => screen.getBoundingClientRect().top + y);
      const view = window.innerHeight;
      const to = settleAt({ edges, forward, travel, view, y });
      if (to !== null) {
        const end = document.documentElement.scrollHeight - view;
        glide(Math.min(end, Math.max(0, to)));
      }
    };

    const wait = () => {
      clearTimeout(timer);
      timer = setTimeout(settle, IDLE);
    };
    const move = (down: boolean) => {
      stop();
      moving = true;
      forward = down;
      wait();
    };

    const onWheel = (event: WheelEvent) => {
      // Not when zooming, or moving something sideways.
      if (!event.ctrlKey && Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
        move(event.deltaY > 0);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      const down = KEYS[event.key];
      const busy =
        event.target instanceof Element &&
        event.target.closest(`${FIELD}, button, a, [role=radio]`);
      if (down === undefined || busy) {
        stop();
      } else {
        move(down && !event.shiftKey);
      }
    };
    const onTouch = () => {
      stop();
      held = true;
      moving = false;
      rest = window.scrollY;
    };
    const onLift = (event: TouchEvent) => {
      if (event.touches.length > 0) {
        return;
      }
      held = false;
      // Typing brings up a keyboard, which scrolls the page by itself.
      moving = !document.activeElement?.matches(FIELD);
      wait();
    };
    const onPress = (event: PointerEvent) => {
      if (event.pointerType === "mouse") {
        stop();
        moving = false;
      }
    };
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (held || (moving && y !== last)) {
        forward = y > last;
      }
      last = y;
      wait();
    };

    const quiet = { passive: true };
    window.addEventListener("wheel", onWheel, quiet);
    window.addEventListener("keydown", onKey);
    window.addEventListener("touchstart", onTouch, quiet);
    window.addEventListener("touchend", onLift, quiet);
    window.addEventListener("touchcancel", onLift, quiet);
    window.addEventListener("pointerdown", onPress, quiet);
    window.addEventListener("scroll", onScroll, quiet);
    return () => {
      stop();
      clearTimeout(timer);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("touchstart", onTouch);
      window.removeEventListener("touchend", onLift);
      window.removeEventListener("touchcancel", onLift);
      window.removeEventListener("pointerdown", onPress);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return null;
}
