"use client";

import type { ReactNode } from "react";
import { useCallback, useId, useRef, useState } from "react";
import type { GoodId } from "@/components/landing/goods";
import { GOODS, keepOf, usd } from "@/components/landing/goods";
import type { Turn } from "@/components/landing/product-3d";
import { Product3D } from "@/components/landing/product-3d";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import styles from "./sell.module.css";

const IDS = Object.keys(GOODS) as GoodId[];

/** Slides a new wall colour in. Its edge passes the product when that is edge-on. */
function sweep(grounds: HTMLElement, tint: string, middle: number, turn: Turn) {
  const wall = document.createElement("span");
  wall.className = tint;
  grounds.append(wall);
  const done = () => {
    // Whatever this one covers is no longer needed.
    while (wall.previousElementSibling) {
      wall.previousElementSibling.remove();
    }
  };
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    done();
    return;
  }
  // Picked again just before the turn: still leave the eye time to follow.
  const edge = Math.max(turn.edge, 140);
  const duration = edge + turn.rest;
  wall
    .animate(
      [
        { easing: "cubic-bezier(0.11, 0, 0.5, 0)", translate: "-100% 0" },
        {
          easing: "cubic-bezier(0.33, 1, 0.68, 1)",
          offset: edge / duration,
          translate: `${(middle - 1) * 100}% 0`,
        },
        { translate: "0 0" },
      ],
      { duration }
    )
    .finished.then(done, () => undefined);
}

/** Five kinds to pick from, beside the one product on show. */
export function SellShelf({ children }: { children: ReactNode }) {
  const name = useId();
  const [picked, setPicked] = useState<GoodId>("box");
  const [live, setLive] = useState(false);
  const grounds = useRef<HTMLDivElement>(null);
  const stand = useRef<HTMLDivElement>(null);
  const good = GOODS[picked];

  const onTurn = useCallback(
    (turn: Turn) => {
      const wall = grounds.current;
      const place = stand.current?.getBoundingClientRect();
      if (wall && place) {
        const middle = (place.left + place.width / 2) / wall.clientWidth;
        sweep(wall, GOODS[picked].tint, middle, turn);
      }
    },
    [picked]
  );

  return (
    <div className={cn(styles.shop, "relative isolate")}>
      <div aria-hidden="true" className={styles.grounds} ref={grounds}>
        <span className={GOODS.box.tint} />
      </div>
      <div aria-hidden="true" className={styles.board} />
      <div className="mx-auto grid max-w-7xl grid-cols-1 items-end px-5 pt-10 lg:min-h-[min(calc(100dvh-4rem),54rem)] lg:grid-cols-[1fr_1.1fr] lg:gap-6 lg:px-10 lg:pt-8">
        <div className="pointer-events-none relative z-10 lg:pb-[calc(var(--board)+5svh)]">
          {children}
          {/* Native radios, so the arrow keys just work. */}
          <div
            aria-labelledby="sell-title"
            className="pointer-events-auto mt-3 flex flex-wrap gap-x-4 lg:w-fit lg:flex-col"
            role="radiogroup"
          >
            {IDS.map((id) => (
              <Label className="relative block" key={id}>
                <input
                  checked={id === picked}
                  className="peer absolute inset-0 size-full cursor-pointer appearance-none rounded-lg"
                  name={name}
                  onChange={() => setPicked(id)}
                  type="radio"
                  value={id}
                />
                <span
                  className={cn(
                    styles.kind,
                    "font-display text-display-lg md:text-display-xl lg:text-display-2xl pointer-events-none block rounded-lg"
                  )}
                >
                  {GOODS[id].kind}
                </span>
              </Label>
            ))}
          </div>
        </div>
        <div className="flex flex-col items-center" ref={stand}>
          <Product3D id={picked} onLive={setLive} onTurn={onTurn} />
          <div className="relative z-10 flex h-(--board) w-full max-w-md flex-col justify-center gap-2">
            <div
              aria-live="polite"
              className={cn(
                styles.words,
                "bg-card text-foreground rounded-md px-4 py-3"
              )}
            >
              <div key={picked}>
                <p className="text-title-3 flex justify-between gap-4">
                  <span>{good.name}</span>
                  <b className="font-semibold tabular-nums">
                    {usd(good.price, true)}
                  </b>
                </p>
                <p
                  className={cn(
                    styles.line,
                    "text-body-sm text-muted-foreground mt-1 text-pretty"
                  )}
                >
                  {good.line}
                </p>
                <p className="text-body-sm mt-1 tabular-nums">
                  You keep {usd(keepOf(good.price))}
                </p>
              </div>
            </div>
            <p
              className={cn(
                "text-caption text-shelf-muted text-center transition-opacity duration-300",
                !live && "opacity-0"
              )}
            >
              Drag it to look round the back
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
