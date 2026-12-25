"use client";

import Link from "next/link";
import { useRef } from "react";
import { ease } from "@/components/landing/scroll";
import {
  SAMPLE_ACTION,
  SAMPLE_LINE,
  SAMPLE_PRODUCTS,
} from "@/components/landing/store-front";
import type { StoreLook } from "@/components/landing/store-themes";
import { STORE_LOOKS } from "@/components/landing/store-themes";
import { StoreLayout } from "@/components/storefront/store-layout";
import { StoreThemeProvider } from "@/components/storefront/store-theme-provider";
import { Button } from "@/components/ui/button";
import { Job } from "./job";
import { Held, hold } from "./pocket-tool";
import styles from "./scenes.module.css";

const [PLAIN, PAINTED] = STORE_LOOKS;

function Shop({ look }: { look: StoreLook }) {
  return (
    <StoreThemeProvider
      className={styles.shop}
      scope={`features-${look.layout}`}
      theme={look}
    >
      <StoreLayout
        action={SAMPLE_ACTION}
        layout={look.layout}
        line={SAMPLE_LINE}
        name="Ada’s shelf"
        products={SAMPLE_PRODUCTS}
      />
    </StoreThemeProvider>
  );
}

/** Two strokes of a wide brush, and it's another store. */
export function LooksJob() {
  const hand = useRef<HTMLDivElement>(null);
  const fresh = useRef<HTMLDivElement>(null);

  const play = (u: number) => {
    // Down the left half, then down the right one.
    const first = ease(u, 0.08, 0.36);
    const second = ease(u, 0.42, 0.7);
    const over = ease(u, 0.34, 0.44);
    const a = first * 104 - 2;
    const b = second * 104 - 2;
    if (fresh.current) {
      fresh.current.style.clipPath = `polygon(0 0, 100% 0, 100% ${b.toFixed(1)}%, 88% ${(b + 1.6).toFixed(1)}%, 76% ${(b - 1.2).toFixed(1)}%, 64% ${(b + 1.8).toFixed(1)}%, 50% ${b.toFixed(1)}%, 50% ${a.toFixed(1)}%, 38% ${(a + 1.8).toFixed(1)}%, 26% ${(a - 1).toFixed(1)}%, 13% ${(a + 1.4).toFixed(1)}%, 0 ${a.toFixed(1)}%)`;
      fresh.current.style.visibility = u > 0.08 ? "visible" : "hidden";
    }
    // The brush is at the bottom of its stroke, and goes back up for the next.
    const stroke = u < 0.39 ? a : 102 - over * 104 + second * 104;
    const away = ease(u, 0.7, 0.94);
    const near = ease(u, 0, 0.1);
    hold(hand.current, {
      turn: 122 - away * 10,
      x: 25 + over * 50 + away * 40 + (1 - near) * 30,
      y: stroke - away * 60 - (1 - near) * 50,
    });
  };

  return (
    <Job
      after={
        <Button asChild size="lg">
          <Link href="/your-store">Try the layouts</Link>
        </Button>
      }
      draw={play}
      ground="bg-tint-pink text-tint-foreground"
      id="look-good"
      line="Pick one of four layouts, then your colours, type and corners. No two stores have to look alike."
      near
      title={
        <>
          <span>Not just</span>
          <span>a new coat</span>
        </>
      }
    >
      <div className={styles.frame} />
      <Shop look={PLAIN} />
      <div aria-hidden className="absolute inset-0" ref={fresh}>
        <Shop look={PAINTED} />
      </div>
      <Held arm="brush" ref={hand} />
    </Job>
  );
}
