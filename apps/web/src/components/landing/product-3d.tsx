"use client";

import Image from "next/image";
import type { PointerEvent, Ref } from "react";
import {
  useEffect,
  useEffectEvent,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import type { GoodId } from "@/components/landing/goods";
import { GOODS, goodImage } from "@/components/landing/goods";
import type { Spring } from "@/components/landing/scroll";
import { follow } from "@/components/landing/scroll";
import type { Studio } from "@/components/landing/sell-studio";
import { cn } from "@/lib/utils";
import styles from "./sell.module.css";

const IDS = Object.keys(GOODS) as GoodId[];
/** A drag across the whole product takes it once round. */
const FULL_TURN = 360;
/** Stiffness of the way home after a drag, per second. */
const HOME = 7;
/** This many slow frames, and the picture is drawn with fewer pixels. */
const SLOW = { frames: 6, ms: 34 };
/** How sharply it can still be drawn, before the stills take over. */
const SHARPNESS = [1, 0.7];
const TURNED = 0.05;

const savesData = () =>
  Boolean(
    (navigator as { connection?: { saveData?: boolean } }).connection?.saveData
  );

export interface Product {
  /** Shows a product, some degrees from its resting pose. */
  show: (id: GoodId, angle: number) => void;
}

/**
 * One product that turns to the angle it is given, and can be dragged round.
 * It starts as its still picture and becomes a live one when the 3D is ready;
 * without WebGL, with Save-Data or with reduced motion it stays the picture.
 */
export function Product3D({
  className,
  first,
  ref,
}: {
  className?: string;
  first: GoodId;
  ref: Ref<Product>;
}) {
  const box = useRef<HTMLDivElement>(null);
  const studio = useRef<Studio>(null);
  const pose = useRef({ angle: 0, id: first });
  /** How far a hand has turned it. Lets go to zero. */
  const hand = useRef<Spring>({ speed: 0, value: 0 });
  const grip = useRef<{ at: number; x: number }>(null);
  const frame = useRef(0);
  const [live, setLive] = useState(false);
  const [near, setNear] = useState(false);

  const paint = () => {
    const { angle, id } = pose.current;
    const degrees = angle + hand.current.value;
    if (studio.current) {
      studio.current.draw(id, degrees);
      return;
    }
    // The stills are thin enough to turn like a card.
    for (const photo of box.current?.querySelectorAll("img") ?? []) {
      const shown = photo.dataset.good === id;
      photo.style.opacity = shown ? "1" : "0";
      photo.style.transform = shown
        ? `scaleX(${Math.max(0.02, Math.cos((degrees * Math.PI) / 180) ** 2).toFixed(3)})`
        : "";
    }
  };

  // The stills that were just added take up the pose.
  const settle = useEffectEvent(paint);
  useEffect(() => {
    if (near && !live) {
      settle();
    }
  }, [near, live]);

  useImperativeHandle(ref, () => ({
    show(id, angle) {
      pose.current = { angle, id };
      paint();
    },
  }));

  useEffect(() => {
    const place = box.current;
    if (!place) {
      return;
    }
    let gone = false;
    const canvas = document.createElement("canvas");
    canvas.className = styles.canvas;
    canvas.ariaHidden = "true";
    let sharpness = Math.min(2, Math.max(1.5, window.devicePixelRatio));
    let slow = 0;
    let last = 0;

    const fit = () => {
      const open = studio.current;
      if (open) {
        open.resize(place.clientWidth * open.overscan, sharpness);
        open.draw(pose.current.id, pose.current.angle + hand.current.value);
      }
    };
    const size = new ResizeObserver(fit);

    const giveUp = () => {
      cancelAnimationFrame(frame.current);
      size.disconnect();
      studio.current?.close();
      studio.current = null;
      hand.current = { speed: 0, value: 0 };
      canvas.remove();
      if (!gone) {
        setLive(false);
      }
    };
    canvas.addEventListener("webglcontextlost", giveUp, { once: true });

    // Watches real scrolling: too many slow frames, and it draws fewer pixels.
    // Where even that is slow, the stills turn instead.
    const watch = () => {
      const now = performance.now();
      const ms = now - last;
      last = now;
      if (ms > 400) {
        return;
      }
      slow = ms > SLOW.ms ? slow + 1 : Math.max(0, slow - 0.5);
      if (slow <= SLOW.frames) {
        return;
      }
      slow = 0;
      const next = SHARPNESS.find((ratio) => ratio < sharpness);
      if (next) {
        sharpness = next;
        fit();
      } else {
        giveUp();
      }
    };

    const load = async () => {
      setNear(true);
      if (
        window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
        savesData()
      ) {
        return;
      }
      try {
        const { openStudio } = await import("@/components/landing/sell-studio");
        const open = await openStudio(canvas);
        if (gone) {
          open.close();
          return;
        }
        studio.current = {
          ...open,
          draw(id, degrees) {
            watch();
            if (studio.current) {
              open.draw(id, degrees);
            }
          },
        };
        size.observe(place);
        fit();
        place.append(canvas);
        setLive(true);
      } catch {
        giveUp();
      }
    };

    const sight = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          sight.disconnect();
          load();
        }
      },
      { rootMargin: "50% 0px" }
    );
    sight.observe(place);
    return () => {
      gone = true;
      sight.disconnect();
      giveUp();
    };
  }, []);

  const release = () => {
    if (!grip.current) {
      return;
    }
    grip.current = null;
    // The short way home, from wherever it was left.
    const { speed, value } = hand.current;
    hand.current = {
      speed,
      value: value - Math.round(value / FULL_TURN) * FULL_TURN,
    };
    let last = performance.now();
    const tick = (now: number) => {
      hand.current = follow(hand.current, 0, HOME, Math.min(64, now - last));
      last = now;
      const moving =
        Math.abs(hand.current.value) > TURNED ||
        Math.abs(hand.current.speed) > 1;
      if (!moving) {
        hand.current = { speed: 0, value: 0 };
      }
      paint();
      frame.current = moving ? requestAnimationFrame(tick) : 0;
    };
    frame.current = requestAnimationFrame(tick);
  };
  const press = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button || !studio.current) {
      return;
    }
    cancelAnimationFrame(frame.current);
    event.currentTarget.setPointerCapture(event.pointerId);
    hand.current = { speed: 0, value: hand.current.value };
    grip.current = { at: event.timeStamp, x: event.clientX };
  };
  const pull = (event: PointerEvent<HTMLDivElement>) => {
    const held = grip.current;
    if (!held) {
      return;
    }
    const degrees =
      ((event.clientX - held.x) / event.currentTarget.clientWidth) * FULL_TURN;
    const ms = Math.max(8, event.timeStamp - held.at);
    hand.current = {
      speed: (degrees / ms) * 1000,
      value: hand.current.value + degrees,
    };
    grip.current = { at: event.timeStamp, x: event.clientX };
    paint();
  };

  return (
    <div
      className={cn(styles.product, "select-none", className)}
      data-live={live || undefined}
      onLostPointerCapture={release}
      onPointerDown={press}
      onPointerMove={pull}
      ref={box}
    >
      {(near && !live ? IDS : [first]).map((good) => (
        <Image
          alt=""
          className={styles.photo}
          data-good={good}
          draggable={false}
          height={900}
          key={good}
          loading={near ? "eager" : "lazy"}
          sizes="(min-width: 1024px) 640px, 100vw"
          src={goodImage(good)}
          style={{ opacity: good === first ? 1 : 0 }}
          width={900}
        />
      ))}
    </div>
  );
}
