"use client";

import Image from "next/image";
import type { ReactNode } from "react";
import { useCallback, useEffect, useRef } from "react";
import type { GoodId } from "@/components/landing/goods";
import { GOODS, goodImage, usd } from "@/components/landing/goods";
import { PriceTag } from "@/components/landing/price-tag";
import type { Slot } from "@/components/landing/sale-motion";
import {
  biteAt,
  closedAt,
  flightAt,
  printedAt,
  restAt,
  toTransform,
} from "@/components/landing/sale-motion";
import { Receipt, sumOf } from "@/components/landing/sale-receipt";
import { useSteps } from "@/components/landing/scroll";
import { Stops } from "@/components/landing/stops";
import { cn } from "@/lib/utils";
import styles from "./sale.module.css";

const DECK: GoodId[] = ["box", "can", "font", "book"];
/** The last card stays, so there is always one more to sell. */
const SOLD = DECK.slice(0, -1);
/** How much of the slot's width a card may take. */
const FITS = 0.92;

interface Sizes {
  /** From the top of the paper to the top of what shows after each sale. */
  hidden: number[];
  slot: Slot;
}

/** Measures the still page once, so scrolling only ever writes. */
function measure(root: HTMLElement): Sizes | undefined {
  const deck = root.querySelector<HTMLElement>("[data-deck]");
  const feed = root.querySelector<HTMLElement>("[data-feed]");
  const paper = feed?.firstElementChild as HTMLElement | null | undefined;
  if (!(deck && feed && paper)) {
    return;
  }
  const from = deck.getBoundingClientRect();
  const to = feed.getBoundingClientRect();
  const rows = [...paper.querySelectorAll<HTMLElement>("[data-row]")];
  const foot = paper.querySelector<HTMLElement>("[data-foot]");
  const { width } = from;
  return {
    hidden: [
      foot?.offsetTop ?? 0,
      ...rows.toReversed().map((row) => row.offsetTop),
    ],
    slot: {
      scale: Math.min(1, (to.width * FITS) / width),
      x: (to.left + to.width / 2 - from.left) / width - 0.5,
      y: (to.top - from.top) / width,
    },
  };
}

/** `sold` cards are gone, and the next is `u` of the way into the printer. */
function drawDeck(root: HTMLElement, sold: number, u: number, slot: Slot) {
  const cards = root.querySelectorAll<HTMLElement>("[data-card]");
  for (const [index, { style }] of [...cards].entries()) {
    style.visibility = index < sold ? "hidden" : "visible";
    if (index === sold && u > 0) {
      const flight = flightAt(u, slot);
      style.zIndex = "20";
      style.transform = toTransform(flight, flight.scale);
      style.clipPath = flight.taken
        ? `inset(${(flight.taken * 100).toFixed(2)}% -50% -50%)`
        : "";
    } else {
      style.zIndex = String(DECK.length - index);
      style.transform = toTransform(restAt(index - sold - closedAt(u)));
      style.clipPath = "";
    }
  }
}

function write(sheet: HTMLElement, place: string, text: string) {
  const line = sheet.querySelector(place);
  if (line && line.textContent !== text) {
    line.textContent = text;
  }
}

function drawPaper(
  sheet: HTMLElement,
  sold: number,
  u: number,
  hidden: number[]
) {
  const printed = printedAt(u);
  const count = (from: number, to: number) => from + (to - from) * printed;
  const next = Math.min(SOLD.length, sold + 1);
  // The shop's name comes out with the last sale.
  const tops = hidden.with(-1, 0);
  sheet.style.transform = `translateY(${-count(tops[sold], tops[next]).toFixed(2)}px) rotate(${(biteAt(u) * -0.9).toFixed(3)}deg)`;

  const before = sumOf(SOLD.slice(0, sold));
  const after = sumOf(SOLD.slice(0, next));
  write(
    sheet,
    "[data-fee]",
    `−${usd(Math.round(count(before.fee, after.fee)))}`
  );
  write(sheet, "[data-kept]", usd(Math.round(count(before.kept, after.kept))));
}

/** It lifts as it bites, and its light is on while it prints. */
function drawMachine(machine: HTMLElement, u: number) {
  const printed = printedAt(u);
  machine.style.transform = `translateY(${(biteAt(u) * -6).toFixed(2)}px)`;
  machine.style.setProperty("--lit", printed > 0 && printed < 1 ? "1" : "0");
}

/** A deck, a printer and one long receipt. Every step of the scroll sells one. */
export function SaleCounter({ children }: { children: ReactNode }) {
  const track = useRef<HTMLDivElement>(null);
  const sizes = useRef<Sizes>(undefined);
  const drawn = useRef(0);
  const paper = useRef<HTMLDivElement>(null);
  const machine = useRef<HTMLDivElement>(null);

  const draw = useCallback((at: number) => {
    drawn.current = at;
    const root = track.current;
    const sheet = paper.current;
    sizes.current ??= root ? measure(root) : undefined;
    if (!(root && sheet && machine.current && sizes.current)) {
      return;
    }
    const sold = Math.min(SOLD.length, Math.floor(at));
    const u = sold < SOLD.length ? at - sold : 0;
    drawDeck(root, sold, u, sizes.current.slot);
    drawPaper(sheet, sold, u, sizes.current.hidden);
    drawMachine(machine.current, u);
  }, []);

  useSteps(track, SOLD.length, draw, 0.55);

  useEffect(() => {
    const root = track.current;
    if (!root) {
      return;
    }
    const size = new ResizeObserver(() => {
      sizes.current = undefined;
      draw(drawn.current);
    });
    for (const part of root.querySelectorAll("[data-deck], [data-feed]")) {
      size.observe(part);
    }
    return () => size.disconnect();
  }, [draw]);

  const { kept } = sumOf(SOLD);
  return (
    <div className={styles.track} ref={track}>
      <Stops steps={SOLD.length} />
      <div className={styles.stage}>
        <div className={styles.head}>{children}</div>
        <div aria-hidden="true" className={styles.deck} data-deck>
          {DECK.map((id, place) => (
            <div
              className={cn(styles.card, GOODS[id].tint)}
              data-card={id}
              key={id}
              style={{
                transform: toTransform(restAt(place)),
                zIndex: DECK.length - place,
              }}
            >
              <Image
                alt=""
                className={styles.good}
                height={900}
                sizes="(min-width: 1024px) 420px, 230px"
                src={goodImage(id)}
                width={900}
              />
              <div className={styles.ledge}>
                <PriceTag className={styles.tag} id={id} />
              </div>
            </div>
          ))}
        </div>
        <div className={styles.printer}>
          <div className={styles.machine} ref={machine}>
            <Image
              alt=""
              height={420}
              sizes="(min-width: 1024px) 640px, 480px"
              src="/landing/printer.webp"
              width={1600}
            />
            <span className={styles.light} />
          </div>
          <div className={styles.feed} data-feed>
            <Receipt ref={paper} sales={SOLD} />
          </div>
          <div aria-hidden="true" className={styles.lip} />
        </div>
        <p className="sr-only">
          A sample receipt for{" "}
          {SOLD.map((id) => `${GOODS[id].name}, ${usd(GOODS[id].price)}`).join(
            "; "
          )}
          . After Flik’s fees you keep {usd(kept)}.
        </p>
      </div>
    </div>
  );
}
