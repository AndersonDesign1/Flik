"use client";

import type { ReactNode } from "react";
import { useRef, useState } from "react";
import type { GoodId } from "@/components/landing/goods";
import { GOODS, keepOf, usd } from "@/components/landing/goods";
import type { Product } from "@/components/landing/product-3d";
import { Product3D } from "@/components/landing/product-3d";
import { Prop } from "@/components/landing/prop";
import type { PropName } from "@/components/landing/prop-sizes";
import { useSteps } from "@/components/landing/scroll";
import { showAt } from "@/components/landing/sell-turn";
import { useNear } from "@/components/landing/use-near";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import styles from "./sell.module.css";

const IDS = Object.keys(GOODS) as GoodId[];

/**
 * How each word is set: its size against the window's width, which letters
 * come in front of the product, and what floats round it.
 */
const SET: Record<
  GoodId,
  { extras: [PropName, PropName]; front: number[]; size: number }
> = {
  book: { extras: ["mug", "lamp"], front: [2, 5], size: 25 },
  box: { extras: ["stickers", "swatches"], front: [3, 6], size: 20.6 },
  can: { extras: ["sun", "shades"], front: [2, 5], size: 26 },
  cass: { extras: ["vinyl", "drum"], front: [1, 4], size: 26.5 },
  font: { extras: ["amp", "glyph"], front: [1, 3], size: 33 },
};

/** One word to a window, side by side. `front` leaves only some letters. */
function Words({ front }: { front?: boolean }) {
  return IDS.map((id) => (
    <span
      className="font-display"
      key={id}
      style={{ "--fit": `${SET[id].size}vw` } as React.CSSProperties}
    >
      {[...GOODS[id].kind].map((letter, index) => (
        <span
          className={
            front && !SET[id].front.includes(index) ? "invisible" : undefined
          }
          // biome-ignore lint/suspicious/noArrayIndexKey: letters never move
          key={index}
        >
          {letter}
        </span>
      ))}
    </span>
  ));
}

/**
 * Five kinds of product, one after the other as you scroll: the wall, the word
 * and the product change together, and nothing has to be pressed.
 */
export function SellShelf({ children }: { children: ReactNode }) {
  const track = useRef<HTMLDivElement>(null);
  const walls = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const letters = useRef<HTMLDivElement>(null);
  const extras = useRef<HTMLDivElement>(null);
  const labels = useRef<HTMLUListElement>(null);
  const product = useRef<Product>(null);
  const [active, setActive] = useState(0);
  const near = useNear(track);

  const goTo = useSteps(track, IDS.length - 1, (at) => {
    const { angle, id, turned } = showAt(IDS, at);
    const place = Math.min(IDS.length - 1, Math.floor(at)) + turned;
    product.current?.show(id, angle);
    for (const [index, wall] of [
      ...(walls.current?.children ?? []),
    ].entries()) {
      const out = Math.min(1, Math.max(0, index - place));
      (wall as HTMLElement).style.transform = `translateX(${out * 100}%)`;
    }
    for (const strip of [words.current, letters.current]) {
      if (strip) {
        strip.style.transform = `translateX(${(-place * 100) / IDS.length}%)`;
      }
    }
    // Nearer than the words, so they go by faster.
    for (const [index, pair] of [
      ...(extras.current?.children ?? []),
    ].entries()) {
      const { style } = pair as HTMLElement;
      const away = index - place;
      style.transform = `translate3d(${(away * 160).toFixed(2)}%, 0, 0)`;
      style.setProperty("--lean", `${(away * 50).toFixed(2)}deg`);
    }
    for (const [index, label] of [
      ...(labels.current?.children ?? []),
    ].entries()) {
      const { style } = label as HTMLElement;
      const away = index - place;
      style.transform = `translateY(${(away * 115).toFixed(2)}%)`;
      style.opacity = String(Math.max(0, 1 - Math.abs(away) * 1.8));
    }
    setActive(Math.round(place));
  });

  return (
    <div className={styles.track} ref={track}>
      <div className={styles.stage}>
        <div aria-hidden="true" className={styles.walls} ref={walls}>
          {IDS.map((id) => (
            <span className={GOODS[id].tint} key={id} />
          ))}
        </div>
        <div aria-hidden="true" className={styles.board} />
        <div className={styles.head}>{children}</div>
        {/* The labels below say the same words, for people who listen. */}
        <div aria-hidden="true" className={styles.strip}>
          <div className={styles.words} ref={words}>
            <Words />
          </div>
        </div>
        <Product3D first={IDS[0]} ref={product} />
        <div aria-hidden="true" className={cn(styles.strip, styles.near)}>
          <div className={styles.words} ref={letters}>
            <Words front />
          </div>
        </div>
        <div aria-hidden="true" className={styles.extras} ref={extras}>
          {IDS.map((id) => (
            <div key={id}>
              {SET[id].extras.map((name) => (
                <Prop
                  key={name}
                  name={name}
                  preload={near}
                  sizes="(min-width: 1024px) 260px, 34vw"
                />
              ))}
            </div>
          ))}
        </div>
        <div className={styles.counter}>
          <ul className={styles.labels} ref={labels}>
            {IDS.map((id, index) => {
              const { kind, line, name, price } = GOODS[id];
              return (
                <li
                  className={cn(
                    styles.label,
                    "bg-card text-foreground rounded-md px-4 py-3"
                  )}
                  key={id}
                  style={{ opacity: index ? 0 : 1 }}
                >
                  <h3 className="text-title-3 flex justify-between gap-4">
                    <span>
                      <span className="sr-only">{kind}: </span>
                      {name}
                    </span>
                    <b className="font-semibold tabular-nums">
                      {usd(price, true)}
                    </b>
                  </h3>
                  <p className="text-body-sm text-muted-foreground mt-1 min-h-[2lh] text-pretty">
                    {line}
                  </p>
                  <p className="text-body-sm mt-1 tabular-nums">
                    You keep {usd(keepOf(price))}
                  </p>
                </li>
              );
            })}
          </ul>
          <nav
            aria-label="Kinds of product"
            className={cn(styles.kinds, "dark")}
          >
            {IDS.map((id, index) => (
              <Button
                aria-current={index === active ? "true" : undefined}
                key={id}
                onClick={() => goTo(index)}
                size="sm"
                variant={index === active ? "secondary" : "ghost"}
              >
                {GOODS[id].kind}
              </Button>
            ))}
          </nav>
        </div>
      </div>
    </div>
  );
}
