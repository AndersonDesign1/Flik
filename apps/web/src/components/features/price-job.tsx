"use client";

import { useId, useRef, useState } from "react";
import { feeOn, GOODS } from "@/components/landing/goods";
import { ease } from "@/components/landing/scroll";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { checkPrices } from "@/lib/product-price";
import { formatMoney } from "@/lib/seller-stats";
import { write } from "./handwriting";
import { Job } from "./job";
import { between, Held, hold } from "./pocket-tool";
import styles from "./scenes.module.css";

const WAITING = { turn: 196, x: 128, y: -6 };
const TURN = 214;
const LEAVING = { turn: 208, x: 96, y: 78 };

/** How long each stroke is, so the pen keeps one speed. */
function measure(ink: SVGSVGElement) {
  const paths = [...ink.querySelectorAll("path")];
  const lengths = paths.map((path) => path.getTotalLength());
  return { lengths, paths, total: lengths.reduce((a, b) => a + b, 0) };
}

/** Draws `u` of the price, and says where the nib is, in percent of the arena. */
function draw(ink: SVGSVGElement, arena: HTMLElement, u: number) {
  const { lengths, paths, total } = measure(ink);
  let left = u * total;
  let nib: DOMPoint | undefined;
  for (const [index, path] of paths.entries()) {
    const length = lengths[index];
    const drawn = Math.min(length, Math.max(0, left));
    path.style.strokeDasharray = `${length + 20}`;
    path.style.strokeDashoffset = `${length + 20 - drawn}`;
    path.style.visibility = drawn > 0 ? "visible" : "hidden";
    const matrix = path.getScreenCTM();
    if (matrix && (left > 0 || !nib)) {
      nib = path.getPointAtLength(drawn).matrixTransform(matrix);
    }
    left -= length;
  }
  const box = arena.getBoundingClientRect();
  return nib
    ? {
        x: ((nib.x - box.left) / box.width) * 100,
        y: ((nib.y - box.top) / box.height) * 100,
      }
    : undefined;
}

/** The marker writes a price on a blank tag. Then it's yours to change. */
export function PriceJob() {
  const id = useId();
  const [price, setPrice] = useState("12");
  const check = checkPrices(price, "");
  const cents = check.ok ? Math.round(check.price * 100) : 0;
  const arena = useRef<HTMLDivElement>(null);
  const ink = useRef<SVGSVGElement>(null);
  const hand = useRef<HTMLDivElement>(null);
  const { strokes, width } = write(check.ok ? `$${price.trim()}` : "$");

  const play = (u: number) => {
    if (!(ink.current && arena.current)) {
      return;
    }
    const nib = draw(ink.current, arena.current, ease(u, 0.2, 0.66));
    if (!nib) {
      return;
    }
    const grip = { ...nib, turn: TURN };
    hold(
      hand.current,
      u < 0.5
        ? between(WAITING, grip, ease(u, 0, 0.2))
        : between(grip, LEAVING, ease(u, 0.66, 0.92))
    );
  };

  return (
    <Job
      after={
        <div className="grid w-full max-w-sm grid-cols-2 items-end gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor={id}>Your price, in dollars</Label>
            <Input
              aria-describedby={`${id}-keep`}
              id={id}
              inputMode="decimal"
              maxLength={6}
              onChange={(event) => setPrice(event.target.value)}
              value={price}
            />
          </div>
          <p
            aria-live="polite"
            className="text-body-sm text-pretty"
            id={`${id}-keep`}
          >
            {check.ok && cents > 0 ? "You keep, on Starter" : "On your store"}
            <span className="text-metric block truncate tabular-nums">
              {check.ok && cents > 0 ? formatMoney(cents - feeOn(cents)) : null}
              {check.ok && cents === 0 ? "Free" : null}
              {check.ok ? null : "No price yet"}
            </span>
          </p>
        </div>
      }
      draw={play}
      ground="bg-tint-peach text-tint-foreground"
      id="sell"
      line="Upload the files, set a price and publish. Enter 0 to give something away."
      title={
        <>
          <span>Name</span>
          <span>your price</span>
        </>
      }
    >
      <div className="absolute inset-0" ref={arena}>
        <div aria-hidden className={styles.tag}>
          <p className="text-title-2 lg:text-title-1">{GOODS.can.name}</p>
          <div className={styles.ink}>
            <svg
              fill="none"
              preserveAspectRatio="xMinYMid meet"
              ref={ink}
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={11}
              viewBox={`-6 0 ${Math.max(width, 200)} 108`}
            >
              <title>The price</title>
              {strokes.map(({ d, x }, index) => (
                <path
                  d={d}
                  // biome-ignore lint/suspicious/noArrayIndexKey: strokes have no other name
                  key={`${index}-${d}`}
                  transform={`translate(${x} 0)`}
                />
              ))}
            </svg>
          </div>
        </div>
        <Held arm="pen" ref={hand} />
      </div>
    </Job>
  );
}
