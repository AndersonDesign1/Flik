"use client";

import Image from "next/image";
import type { KeyboardEvent, PointerEvent } from "react";
import { useEffect, useRef, useState } from "react";
import type { GoodId } from "@/components/landing/goods";
import { GOODS, goodImage } from "@/components/landing/goods";
import type { Studio } from "@/components/landing/sell-studio";
import type { Turntable } from "@/components/landing/sell-turntable";
import { createTurntable } from "@/components/landing/sell-turntable";
import { cn } from "@/lib/utils";
import styles from "./sell.module.css";

const IDS = Object.keys(GOODS) as GoodId[];
const REDUCED = "(prefers-reduced-motion: reduce)";
/** How the change is timed while there is only a still picture to change. */
const STILL_TURN = { edge: 160, rest: 340 };
const KEY_STEP = 30;
/** Scrolling past turns the product by this much, either way. */
const SWAY = 7;
/** A drag right across a product takes it half way round. */
const HALF_TURN = 0.5;
/** Only the last stretch of a drag counts as its speed. */
const RECENT = 100;
/** Frames in a row this slow, and the picture is drawn less sharply. */
const SLOW = { frames: 6, ms: 34 };

const reduced = () => window.matchMedia(REDUCED).matches;
const savesData = () =>
  Boolean(
    (navigator as { connection?: { saveData?: boolean } }).connection?.saveData
  );

export interface Turn {
  /** Until the old product is edge-on and the new one takes over, in ms. */
  edge: number;
  /** From there until the new one faces you. */
  rest: number;
}

type Mode =
  | { kind: "loading" | "still" }
  /** Live, with the still it took over from fading out underneath. */
  | { kind: "live"; photo: GoodId };

interface Engine {
  drag: (degrees: number) => void;
  drop: (speed: number) => void;
  nudge: (degrees: number) => void;
  pick: (id: GoodId) => Turn;
}

/** Draws the turntable, only while something moves. */
function runEngine(
  box: HTMLElement,
  studio: Studio,
  table: Turntable
): Engine & { stop: () => void } {
  let frame = 0;
  let last = 0;
  let slow = 0;
  let sharpness = Math.min(2, Math.max(1.5, window.devicePixelRatio));
  let sway = 0;
  let lean = 0;

  const draw = () => studio.draw(table.shown, table.angle + sway);
  const fit = () => {
    studio.resize(box.clientWidth * studio.overscan, sharpness);
    draw();
  };

  const tick = (now: number) => {
    const ms = now - last;
    last = now;
    slow = ms > SLOW.ms ? slow + 1 : 0;
    if (slow > SLOW.frames && sharpness > 1) {
      sharpness = 1;
      fit();
    }
    let moving = false;
    if (reduced()) {
      table.advance(Number.MAX_SAFE_INTEGER);
      sway = 0;
    } else {
      moving = table.advance(ms);
      sway += (lean - sway) * (1 - Math.exp(-ms * 0.008));
      if (Math.abs(lean - sway) > 0.02) {
        moving = true;
      }
    }
    draw();
    frame = moving ? requestAnimationFrame(tick) : 0;
  };
  const wake = () => {
    if (!frame) {
      last = performance.now();
      slow = 0;
      frame = requestAnimationFrame(tick);
    }
  };

  // A few degrees with the scroll, only as decoration.
  const onScroll = () => {
    const { height, top } = box.getBoundingClientRect();
    const middle = (top + height / 2) / window.innerHeight - 0.5;
    if (Math.abs(middle) < 1.2) {
      lean = Math.max(-1, Math.min(1, middle * 1.4)) * -SWAY;
      wake();
    }
  };
  const size = new ResizeObserver(fit);
  size.observe(box);
  window.addEventListener("scroll", onScroll, { passive: true });

  return {
    drag(degrees) {
      table.grab();
      table.drag(degrees);
      wake();
    },
    drop(speed) {
      table.drop(speed);
      wake();
    },
    nudge(degrees) {
      table.nudge(degrees);
      wake();
    },
    pick(id) {
      const turn = table.pick(id);
      wake();
      return turn;
    },
    stop() {
      cancelAnimationFrame(frame);
      size.disconnect();
      window.removeEventListener("scroll", onScroll);
      studio.close();
    },
  };
}

/**
 * One product you can turn round. It starts as its still picture and becomes
 * a live one when the 3D is ready; without WebGL, with Save-Data or with
 * reduced motion it stays the picture.
 */
export function Product3D({
  className,
  id,
  onLive,
  onTurn,
}: {
  className?: string;
  id: GoodId;
  onLive?: (live: boolean) => void;
  onTurn?: (turn: Turn) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const engine = useRef<Engine>(null);
  const wanted = useRef(id);
  const grip = useRef<{ moves: { at: number; x: number }[]; x: number }>(null);
  const [mode, setMode] = useState<Mode>({ kind: "loading" });
  const [turned, setTurned] = useState(0);

  useEffect(() => {
    const place = box.current;
    if (!place) {
      return;
    }
    let gone = false;
    let stop: (() => void) | undefined;
    const canvas = document.createElement("canvas");
    canvas.className = styles.canvas;
    canvas.ariaHidden = "true";
    const giveUp = () => {
      stop?.();
      stop = undefined;
      engine.current = null;
      canvas.remove();
      if (!gone) {
        setMode({ kind: "still" });
        onLive?.(false);
      }
    };
    canvas.addEventListener("webglcontextlost", giveUp, { once: true });

    const load = async () => {
      if (reduced() || savesData()) {
        giveUp();
        return;
      }
      try {
        const { openStudio } = await import("@/components/landing/sell-studio");
        const studio = await openStudio(canvas);
        if (gone) {
          studio.close();
          return;
        }
        const photo = wanted.current;
        const running = runEngine(place, studio, createTurntable(photo));
        ({ stop } = running);
        engine.current = running;
        place.append(canvas);
        setMode({ kind: "live", photo });
        onLive?.(true);
      } catch {
        giveUp();
      }
    };

    const near = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          near.disconnect();
          load();
        }
      },
      { rootMargin: "0px" }
    );
    near.observe(place);
    return () => {
      gone = true;
      near.disconnect();
      giveUp();
    };
  }, [onLive]);

  useEffect(() => {
    if (wanted.current === id) {
      return;
    }
    wanted.current = id;
    onTurn?.(engine.current?.pick(id) ?? STILL_TURN);
  }, [id, onTurn]);

  const live = mode.kind === "live";
  let pictures: GoodId[] = [id];
  if (mode.kind === "live") {
    pictures = [mode.photo];
  } else if (mode.kind === "still") {
    pictures = IDS;
  }

  const press = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button || !engine.current) {
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    grip.current = { moves: [], x: event.clientX };
    setTurned(0);
    engine.current.drag(0);
  };
  const pull = (event: PointerEvent<HTMLDivElement>) => {
    const held = grip.current;
    if (!held) {
      return;
    }
    const across = event.currentTarget.clientWidth * HALF_TURN;
    const degrees = ((event.clientX - held.x) / across) * 180;
    held.x = event.clientX;
    held.moves.push({ at: event.timeStamp, x: degrees });
    engine.current?.drag(degrees);
  };
  const release = (event: PointerEvent<HTMLDivElement>) => {
    const held = grip.current;
    if (!held) {
      return;
    }
    grip.current = null;
    const recent = held.moves.filter(({ at }) => event.timeStamp - at < RECENT);
    const degrees = recent.reduce((sum, { x }) => sum + x, 0);
    const [first] = recent;
    const ms = first ? Math.max(16, event.timeStamp - first.at) : 1;
    engine.current?.drop(degrees / ms);
  };
  const turnBy = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowLeft: -KEY_STEP, ArrowRight: KEY_STEP, Home: 0 }[
      event.key === "Escape" ? "Home" : event.key
    ];
    if (step === undefined) {
      return;
    }
    event.preventDefault();
    engine.current?.nudge(step);
    setTurned(step ? (turned + step + 360) % 360 : 0);
  };

  return (
    <div
      className={cn(
        styles.product,
        "focus-visible:ring-ring rounded-2xl select-none focus-visible:ring-2 focus-visible:outline-none",
        className
      )}
      onLostPointerCapture={release}
      onPointerDown={press}
      onPointerMove={pull}
      ref={box}
      {...(live && {
        "aria-label": `Turn ${GOODS[id].name}`,
        "aria-valuemax": 359,
        "aria-valuemin": 0,
        "aria-valuenow": turned,
        "aria-valuetext": `${turned} degrees round`,
        "data-live": "",
        onKeyDown: turnBy,
        role: "slider",
        tabIndex: 0,
      })}
    >
      {pictures.map((good) => (
        <Image
          alt={good === id && !live ? GOODS[good].alt : ""}
          className={styles.photo}
          data-shown={(good === id && !live) || undefined}
          draggable={false}
          height={900}
          key={good}
          sizes="(min-width: 1024px) 760px, 118vw"
          src={goodImage(good)}
          width={900}
        />
      ))}
    </div>
  );
}
