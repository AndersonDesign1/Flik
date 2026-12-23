"use client";

import {
  ArrowUUpLeftIcon as ArrowUUpLeft,
  HandSwipeRightIcon as HandSwipeRight,
} from "@phosphor-icons/react/ssr";
import Image from "next/image";
import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import type { GoodId } from "@/components/landing/goods";
import { GOODS, goodImage, keepOf, usd } from "@/components/landing/goods";
import { PriceTag } from "@/components/landing/price-tag";
import type { Sale } from "@/components/landing/sale-machine";
import { createSale } from "@/components/landing/sale-machine";
import { restAt, toTransform } from "@/components/landing/sale-motion";
import type { Slip } from "@/components/landing/sale-receipt";
import { Receipt } from "@/components/landing/sale-receipt";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import styles from "./sale.module.css";

const DECK: GoodId[] = ["box", "can", "font", "cass", "book"];
/** Long enough in view to be looked at before the first card goes by itself. */
const LOOK = 700;

/** The deck, the printer and the receipt. Works by hand, button and key. */
export function SaleCounter({ children }: { children: ReactNode }) {
  const stage = useRef<HTMLDivElement>(null);
  const deck = useRef<HTMLDivElement>(null);
  const feed = useRef<HTMLDivElement>(null);
  const light = useRef<HTMLSpanElement>(null);
  const machine = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLElement>(null);
  const total = useRef<HTMLParagraphElement>(null);
  const sale = useRef<Sale>(null);
  const [front, setFront] = useState<GoodId>(DECK[0]);
  const [slip, setSlip] = useState<Slip>({ id: "font", kept: 0, sales: 0 });

  useEffect(() => {
    const parts = {
      deck: deck.current,
      feed: feed.current,
      light: light.current,
      machine: machine.current,
      sheet: sheet.current,
      total: total.current,
    };
    const { deck: cards, feed: paper, light: lamp } = parts;
    if (
      !(
        cards &&
        paper &&
        lamp &&
        parts.machine &&
        parts.sheet &&
        parts.total &&
        stage.current
      )
    ) {
      return;
    }
    const running = createSale(
      {
        cards: [...cards.querySelectorAll<HTMLElement>("[data-card]")],
        deck: cards,
        feed: paper,
        light: lamp,
        machine: parts.machine,
        sheet: parts.sheet,
        total: parts.total,
      },
      {
        onFront: setFront,
        onSold: (id) =>
          setSlip(({ kept, sales }) => ({
            id,
            kept: kept + keepOf(GOODS[id].price),
            sales: sales + 1,
          })),
      }
    );
    sale.current = running;
    const root = stage.current;

    // The first card goes by itself, once, when the deck and the printer are
    // both in sight. Any touch or key press before that takes over for good.
    let wait: ReturnType<typeof setTimeout> | undefined;
    const seen = new IntersectionObserver(
      ([entry]) => {
        clearTimeout(wait);
        const share =
          entry.intersectionRect.height /
          Math.min(
            entry.boundingClientRect.height,
            entry.rootBounds?.height ?? Number.POSITIVE_INFINITY
          );
        if (share > 0.72) {
          wait = setTimeout(() => {
            stop();
            running.demo();
          }, LOOK);
        }
      },
      { rootMargin: "-64px 0px 0px", threshold: [0.4, 0.5, 0.6, 0.7, 0.8, 0.9] }
    );
    const stop = () => {
      clearTimeout(wait);
      seen.disconnect();
      root.removeEventListener("pointerdown", stop, true);
      root.removeEventListener("keydown", stop, true);
    };
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      seen.observe(root);
      root.addEventListener("pointerdown", stop, true);
      root.addEventListener("keydown", stop, true);
    }
    return () => {
      stop();
      running.destroy();
    };
  }, []);

  const { name, price } = GOODS[front];
  const sold = GOODS[slip.id];
  return (
    <div className={styles.stage} ref={stage}>
      <div className={styles.head}>{children}</div>
      <div className={styles.side}>
        <div aria-hidden className={styles.deck} ref={deck}>
          {DECK.map((id, place) => (
            <div
              className={cn(styles.card, "select-none", GOODS[id].tint)}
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
                draggable={false}
                height={900}
                sizes="(min-width: 1024px) 392px, 230px"
                src={goodImage(id)}
                width={900}
              />
              <div className={styles.ledge}>
                <PriceTag className={styles.tag} id={id} />
              </div>
            </div>
          ))}
        </div>
        <fieldset className={cn(styles.actions, "dark")}>
          <legend className="sr-only">Products to sell</legend>
          <Button
            aria-label={`Flick it: sell ${name} for ${usd(price, true)}`}
            onClick={() => sale.current?.flick()}
            size="lg"
            variant="brand"
          >
            Flick it
            <HandSwipeRight aria-hidden />
          </Button>
          <Button
            onClick={() => sale.current?.next()}
            size="lg"
            variant="outline"
          >
            <ArrowUUpLeft aria-hidden />
            Next card
          </Button>
        </fieldset>
      </div>
      <div className={styles.printer}>
        <div className={styles.machine} ref={machine}>
          <Image
            alt=""
            height={420}
            sizes="(min-width: 1024px) 560px, 480px"
            src="/landing/printer.webp"
            width={1600}
          />
          <span className={styles.light} ref={light} />
        </div>
        <div className={styles.feed} ref={feed}>
          <Receipt ref={sheet} slip={slip} total={total} />
        </div>
        <div aria-hidden className={styles.lip} />
      </div>
      <p className="sr-only" role="status">
        {slip.sales > 0
          ? `Sample sale ${slip.sales}: ${sold.name}, ${usd(sold.price)}. You keep ${usd(keepOf(sold.price))}.`
          : ""}
      </p>
    </div>
  );
}
