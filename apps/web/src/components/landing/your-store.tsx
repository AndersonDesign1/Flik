"use client";

import Link from "next/link";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useClaimName } from "@/components/landing/claim-name";
import { useSteps } from "@/components/landing/scroll";
import { Stops } from "@/components/landing/stops";
import { StoreFront } from "@/components/landing/store-front";
import type { StoreLookName } from "@/components/landing/store-themes";
import { STORE_LOOKS } from "@/components/landing/store-themes";
import { Button } from "@/components/ui/button";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { slugify } from "@/lib/slugify";
import { resolveStoreTheme, STORE_LAYOUT_INFO } from "@/lib/store-theme/theme";
import styles from "./store.module.css";

const LAST = STORE_LOOKS.length - 1;

/** The colour each look puts on the wall. */
const WALLS = STORE_LOOKS.map(
  (look) => resolveStoreTheme(look).vars["--store-button"]
);

const named = (slug: string) =>
  slug
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

/** How far the edge climbs over half the width of the window. */
const SLOPE = 6;

/**
 * The part of the stage a look covers while it's pulled up over the last one:
 * all of it at 1, none at 0. Its edge slopes, a different way each time.
 */
function cover(up: number, place: number) {
  const way = place % 2 ? SLOPE : -SLOPE;
  const middle = `${(1 - up) * 100}% + ${(1 - 2 * up) * SLOPE}vw`;
  return `polygon(0 calc(${middle} + ${way}vw), 100% calc(${middle} - ${way}vw), 100% 100%, 0 100%)`;
}

/**
 * One storefront in four looks, stacked. Scrolling pulls the next look up over
 * the one before it, so every letter and corner changes along the edge.
 */
export function YourStore() {
  const track = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  // The other looks bring their own fonts, so they're only added near here.
  const [near, setNear] = useState(false);
  const slug = slugify(useClaimName()) || "ada";
  const at = useRef(0);

  const draw = (wanted: number) => {
    at.current = wanted;
    const looks = [
      ...(stage.current?.querySelectorAll<HTMLElement>("[data-look]") ?? []),
    ];
    // Jumped here before the rest were added: the first one holds the stage.
    const value = Math.min(wanted, Math.max(0, looks.length - 1));
    for (const [place, look] of looks.entries()) {
      const up = Math.min(1, Math.max(0, value - place + 1));
      const shows = up > 0 && value < place + 1;
      look.style.visibility = shows ? "visible" : "hidden";
      look.style.clipPath = up < 1 ? cover(up, place) : "none";
    }
    if (track.current) {
      track.current.style.backgroundColor = WALLS[Math.ceil(value)];
    }
    setStep(Math.round(value));
  };

  const goTo = useSteps(track, LAST, draw, 0.7);

  // The looks that were just added take their places.
  const settle = useEffectEvent(() => draw(at.current));
  useEffect(() => {
    if (near) {
      settle();
    }
  }, [near]);

  useEffect(() => {
    const root = track.current;
    if (!root) {
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setNear(true);
          observer.disconnect();
        }
      },
      { rootMargin: "120% 0px" }
    );
    observer.observe(root);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      className={styles.track}
      data-screen
      id="store"
      ref={track}
      style={{ backgroundColor: WALLS[0] }}
    >
      <Stops steps={LAST} />
      <div className={styles.stage} ref={stage}>
        {STORE_LOOKS.map((look, place) =>
          place === 0 || near ? (
            <div className={styles.look} data-look key={look.name}>
              <StoreFront
                look={look}
                main={place === 0}
                owner={named(slug)}
                slug={slug}
              />
            </div>
          ) : null
        )}
        <div className={styles.picker}>
          <SegmentedControl<StoreLookName>
            label="Layout of the sample store"
            onChange={(name) =>
              goTo(STORE_LOOKS.findIndex((look) => look.name === name))
            }
            options={STORE_LOOKS.map(({ layout, name }) => ({
              label: STORE_LAYOUT_INFO[layout].label,
              value: name,
            }))}
            value={STORE_LOOKS[step].name}
          />
          <Button asChild className="h-auto" variant="quiet">
            <Link href="/your-store">Try it</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
