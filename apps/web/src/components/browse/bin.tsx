"use client";

import type { RefObject } from "react";
import { useRef } from "react";
import { Prop } from "@/components/landing/prop";
import { ease, useSteps } from "@/components/landing/scroll";
import {
  KIND_MARKS,
  KIND_PAINT,
  printSize,
} from "@/components/storefront/product-box";
import { CATALOG_CATEGORIES } from "@/lib/catalog";
import { productKind } from "@/lib/product-kind";
import { cn } from "@/lib/utils";
import styles from "./bin.module.css";
import type { ShelfProduct } from "./shelves";

/** More than this and the last ones are too deep in the bin to see. */
const MOST = 6;
/** How far apart they stand, in pixels, and how far they lean back and fall. */
const GAP = 38;
const LEAN = 9;
const FALL = -74;

interface Sleeve {
  coverUrl?: string;
  key: string;
  /** Dividers say which department starts here. */
  mark?: (typeof KIND_MARKS)[keyof typeof KIND_MARKS];
  name: string;
  paint: string;
}

/** A divider for every department, with the newest products behind their own. */
function fill(products: ShelfProduct[]): Sleeve[] {
  const shown = products.slice(0, MOST);
  return CATALOG_CATEGORIES.flatMap(({ name, slug }) => [
    { key: slug, mark: KIND_MARKS[slug], name, paint: KIND_PAINT[slug] },
    ...shown
      .filter(({ category }) => productKind(category) === slug)
      .map((product) => ({
        coverUrl: product.coverUrl,
        key: product._id,
        name: product.name,
        paint: KIND_PAINT[slug],
      })),
  ]);
}

/** Puts every sleeve where it is when `at` of the bin has been flicked. */
function flick(sleeves: Element[], at: number) {
  const last = sleeves.length - 1;
  const gone = at * last;
  for (const [index, sleeve] of sleeves.entries()) {
    const fallen = index === last ? 0 : ease(gone - index, 0, 1);
    const deep = Math.max(0, index - gone);
    (sleeve as HTMLElement).style.transform =
      `translateZ(${(-deep * GAP).toFixed(1)}px) rotateX(${(LEAN + (FALL - LEAN) * fallen).toFixed(2)}deg)`;
  }
}

/**
 * Flick through what's for sale. One push of the scroll runs through the whole
 * bin. The products are listed below too, so this is only for the eye.
 */
export function Bin({
  products,
  track,
}: {
  products: ShelfProduct[];
  track: RefObject<HTMLElement | null>;
}) {
  const pile = useRef<HTMLDivElement>(null);
  const sleeves = fill(products);

  useSteps(
    track,
    1,
    (at) => {
      flick([...(pile.current?.children ?? [])], ease(at, 0, 0.9));
    },
    0.42
  );

  return (
    <div aria-hidden className={styles.bin}>
      <div className={styles.sleeves} ref={pile}>
        {sleeves.map(({ coverUrl, key, mark: Mark, name, paint }, index) => (
          <div
            className={styles.sleeve}
            key={key}
            style={
              {
                "--paint": paint,
                "--print": `${(printSize(name) * 1.25).toFixed(1)}cqw`,
                transform: `translateZ(${-index * GAP}px) rotateX(${LEAN}deg)`,
                zIndex: sleeves.length - index,
              } as React.CSSProperties
            }
          >
            <div className={styles.back} />
            <div className={styles.face}>
              {coverUrl ? (
                // biome-ignore lint/performance/noImgElement: covers come from file storage on another host, already sized by the seller.
                // biome-ignore lint/correctness/useImageSize: the sleeve sets the size; covers vary in shape.
                <img alt="" src={coverUrl} />
              ) : (
                <div className={cn(styles.print, "font-display")}>
                  <span>{name}</span>
                  {Mark ? <Mark weight="duotone" /> : null}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
      <div className={styles.front}>
        <Prop name="binfront" preload sizes="(min-width: 1024px) 50vw, 100vw" />
        <span className={cn(styles.label, "font-display")}>For sale</span>
      </div>
    </div>
  );
}
