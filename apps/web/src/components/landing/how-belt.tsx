"use client";

import { useRef } from "react";
import { BELT_STEPS, beltAt, PLACES } from "@/components/landing/belt-motion";
import { keepOf, STORE_ADDRESS, usd } from "@/components/landing/goods";
import { Prop } from "@/components/landing/prop";
import { ease, useSteps } from "@/components/landing/scroll";
import { Stops } from "@/components/landing/stops";
import { useNear } from "@/components/landing/use-near";
import { cn } from "@/lib/utils";
import styles from "./how-it-works.module.css";

const PRICE = 2900;

const STOPS = [
  {
    note: "Start with a zip, a PDF or a whole folder.",
    tint: "bg-tint-violet",
    word: "From file to first sale",
  },
  {
    note: "Upload the file once. It comes out as a product with its own page.",
    tint: "bg-tint-sun",
    word: "Make it",
  },
  {
    note: `This one is ${usd(PRICE, true)}. Change it whenever you like.`,
    tint: "bg-tint-blue",
    word: "Price it",
  },
  {
    note: "One link opens your store on any screen.",
    tint: "bg-tint-peach",
    word: "Share it",
  },
  {
    note: `You keep ${usd(keepOf(PRICE))} of ${usd(PRICE, true)} on Starter.`,
    tint: "bg-tint-pink",
    word: "Sold",
  },
];

/** Moves something along or off the belt, in the belt's own units. */
const put = (element: HTMLElement | null, x: number, up = 0, turn = 0) => {
  if (element) {
    element.style.transform = `translate3d(calc(var(--u) * ${x.toFixed(4)}), calc(var(--u) * ${(-up).toFixed(4)}), 0) rotate(${turn.toFixed(2)}deg)`;
  }
};

/** Where something stands on the belt, by its middle. */
const at = (x: number) => ({ "--x": x }) as React.CSSProperties;

/**
 * From a file to a sale on one conveyor belt. The screen holds still, the
 * product stays in the middle, and the scroll runs the belt.
 */
export function HowBelt() {
  const track = useRef<HTMLDivElement>(null);
  const walls = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const notes = useRef<HTMLOListElement>(null);
  const world = useRef<HTMLDivElement>(null);
  const product = useRef<HTMLDivElement>(null);
  const shown = useRef<HTMLDivElement>(null);
  const stamp = useRef<HTMLDivElement>(null);
  const near = useNear(track);

  const run = (now: number) => {
    const { lift, made, priced, stamp: down, tilt, x } = beltAt(now);
    put(world.current, -x);
    put(product.current, x, lift, tilt);
    // The phone's page is a window onto the same belt.
    put(shown.current, x - PLACES.phone, lift, tilt);
    put(stamp.current, 0, -down * 0.95);
    for (const box of [product.current, shown.current]) {
      box?.toggleAttribute("data-made", made);
      box?.toggleAttribute("data-priced", priced);
    }
    if (strip.current) {
      const word = Math.floor(now) + ease(now % 1, 0, 0.8);
      strip.current.style.transform = `translate3d(${(-word * 100) / STOPS.length}%, 0, 0)`;
    }
    for (const [index, wall] of [
      ...(walls.current?.children ?? []),
    ].entries()) {
      if (index) {
        const open = ease(now, index - 0.9, index - 0.2);
        (wall as HTMLElement).style.clipPath =
          `circle(${(open * 125).toFixed(2)}% at 50% 72%)`;
      }
    }
    for (const [index, note] of [
      ...(notes.current?.children ?? []),
    ].entries()) {
      const { style } = note as HTMLElement;
      // It goes as the belt starts, and the next one waits for it to stop.
      const seen = ease(now, index - 0.4, index - 0.1);
      const gone = ease(now, index, index + 0.3);
      style.opacity = String(index ? seen * (1 - gone) : 1 - gone);
    }
  };
  useSteps(track, BELT_STEPS, run, 0.6);

  const goods = (
    <>
      <Prop
        className={styles.folder}
        name="folder"
        preload={near}
        sizes="240px"
      />
      <Prop className={styles.pack} name="pack" preload={near} sizes="240px" />
      <Prop
        className={styles.pricetag}
        name="pricetag"
        preload={near}
        sizes="120px"
      />
    </>
  );

  return (
    <div className={styles.track} ref={track}>
      <Stops steps={BELT_STEPS} />
      <noscript>
        <style>
          {
            "#how [data-notes]{display:block}#how [data-notes] li{opacity:1!important}#how [data-notes] p{font-size:.8125rem;line-height:1.3}"
          }
        </style>
      </noscript>
      <div className={styles.stage}>
        <div aria-hidden className={styles.walls} ref={walls}>
          {STOPS.map(({ tint, word }) => (
            <span className={tint} key={word} />
          ))}
        </div>
        <div className={styles.strip}>
          <div className={styles.words} ref={strip}>
            {STOPS.map(({ word }, index) =>
              index ? (
                <span aria-hidden className="font-display" key={word}>
                  {word}
                </span>
              ) : (
                <h2
                  className="font-display text-balance"
                  id="how-title"
                  key={word}
                >
                  {word}
                </h2>
              )
            )}
          </div>
        </div>
        <div aria-hidden className={styles.floor} />
        <div aria-hidden className={styles.world} ref={world}>
          <div className={styles.belt} />
          <Prop
            className={cn(styles.thing, styles.crate)}
            name="crate-back"
            preload={near}
            sizes="320px"
          />
          <div className={styles.product} ref={product}>
            {goods}
          </div>
          <Prop
            className={cn(styles.thing, styles.crate)}
            name="crate-front"
            preload={near}
            sizes="320px"
          />
          <Prop
            className={cn(styles.thing, styles.press)}
            name="press"
            preload={near}
            sizes="440px"
          />
          <div className={styles.stamp} ref={stamp} style={at(PLACES.gantry)}>
            <Prop name="stamp" preload={near} sizes="120px" />
          </div>
          <Prop
            className={cn(styles.thing, styles.gantry)}
            name="gantry"
            preload={near}
            sizes="440px"
          />
          <div className={styles.phone} style={at(PLACES.phone)}>
            <Prop name="phone" preload={near} sizes="320px" />
            <div className={styles.page}>
              <p className="text-code truncate font-mono">{STORE_ADDRESS}you</p>
              <div className={styles.product} ref={shown}>
                {goods}
              </div>
              <p className={styles.buy}>
                <span>Buy now</span>
                <span className="tabular-nums">{usd(PRICE, true)}</span>
              </p>
            </div>
          </div>
        </div>
        <ol className={styles.notes} data-notes ref={notes}>
          {STOPS.map(({ note, word }, index) => (
            <li key={word} style={{ opacity: index ? 0 : 1 }}>
              {index ? <h3 className="sr-only">{word}</h3> : null}
              <p className="text-body-lg lg:text-title-1 text-balance">
                {note}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
