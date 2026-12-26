"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { KPI_PERIOD_OPTIONS } from "@/components/dashboard/home/metrics";
import { GROUNDS } from "@/components/shared/page-ground";
import { ProductBox } from "@/components/storefront/product-box";
import { SegmentedControl } from "@/components/ui/segmented-control";
import type { Trend } from "@/components/ui/trend-chip";
import type { ProductLook } from "@/hooks/use-product-looks";
import { firstName, greeting } from "@/lib/seller-home";
import type { ProductSales } from "@/lib/seller-stats";
import { formatMoney } from "@/lib/seller-stats";
import { cn } from "@/lib/utils";
import styles from "./hero-shelf.module.css";

/** Only empty cents go: $0.99 must never read as $0. */
const NO_CENTS = /[.,]00$/u;
const SMALLEST = 0.7;

/** How wide a box stands next to the best seller's. */
export function boxShare(revenue: number, best: number) {
  return best > 0
    ? SMALLEST + (1 - SMALLEST) * Math.sqrt(revenue / best)
    : SMALLEST;
}

function trendLine(days: number, change?: Trend) {
  if (!change) {
    return "Nothing to compare it with yet";
  }
  return `${change.up ? "Up" : "Down"} ${change.label} on the ${days} days before`;
}

function Good({
  currency,
  href,
  look,
  product,
  share,
}: {
  currency?: string;
  href?: string;
  look?: ProductLook;
  product: ProductSales;
  share: number;
}) {
  const inside = (
    <>
      <span className={styles.stand}>
        <span style={{ width: `${share * 100}%` }}>
          <ProductBox
            category={look?.category}
            coverUrl={look?.coverUrl}
            name={product.name}
          />
        </span>
      </span>
      <span className={styles.rail}>
        <span className="text-body-sm truncate font-medium">
          {product.name}
        </span>
        <span className="text-body-sm truncate tabular-nums">
          {formatMoney(product.revenueMinor, currency)}
        </span>
      </span>
    </>
  );
  return href ? (
    <Link className={styles.good} href={href}>
      {inside}
    </Link>
  ) : (
    <span className={styles.good}>{inside}</span>
  );
}

/**
 * The top of Overview: what came in, as big as it deserves, on a shelf with
 * the products that brought it in. A box is bigger the more it made.
 */
export function HeroShelf({
  best,
  change,
  children,
  currency,
  days,
  heading: Heading = "h1",
  hrefFor,
  looks,
  name,
  onDays,
  total,
}: {
  best: ProductSales[];
  change?: Trend;
  /** A control to sit beside the period. */
  children?: ReactNode;
  /** What the best sellers' money is in. */
  currency?: string;
  days: number;
  heading?: "h1" | "p";
  /** Where a best seller leads. Without it, they're only there to look at. */
  hrefFor?: (productId: string) => string;
  /** What each product looks like, by id. */
  looks: ReadonlyMap<string, ProductLook>;
  name?: string | null;
  onDays: (value: string) => void;
  /** What came in, as money, like "$6,067.00". */
  total: string;
}) {
  // The greeting is set after mount, from the seller's own clock, so the
  // server and the browser never disagree.
  const [hello, setHello] = useState("Welcome back");
  useEffect(() => {
    setHello(greeting(new Date().getHours()));
  }, []);
  const first = firstName(name);
  const whole = total.replace(NO_CENTS, "");
  const most = best[0]?.revenueMinor ?? 0;

  return (
    <section className={cn(styles.hero, GROUNDS.pink)}>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4 px-4 pt-4 sm:px-8">
        <Heading className="font-display text-display-md min-w-0 text-balance">
          {[hello, first].filter(Boolean).join(", ")}
        </Heading>
        <div className="flex flex-wrap gap-2">
          {children}
          <SegmentedControl
            label="Numbers for the last"
            onChange={onDays}
            options={KPI_PERIOD_OPTIONS}
            value={String(days)}
          />
        </div>
      </div>
      <div className={styles.shelf}>
        <div className={styles.total}>
          <div className={styles.room}>
            <p
              className={cn(styles.number, "font-display tabular-nums")}
              style={{ "--letters": whole.length } as React.CSSProperties}
            >
              {whole}
            </p>
          </div>
          <div className={styles.rail}>
            <p className="text-body truncate font-medium">
              In sales, last {days} days
            </p>
            <p className="text-body-sm truncate tabular-nums">
              {trendLine(days, change)}
            </p>
          </div>
        </div>
        {best.length > 0 ? (
          <ol aria-label="Best sellers" className={styles.goods}>
            {best.map((product) => (
              <li key={product.productId}>
                <Good
                  currency={currency}
                  href={hrefFor?.(product.productId)}
                  look={looks.get(product.productId)}
                  product={product}
                  share={boxShare(product.revenueMinor, most)}
                />
              </li>
            ))}
          </ol>
        ) : (
          <div className={styles.goods}>
            <div className={styles.none}>
              <p className="text-body-sm max-w-xs pb-6 text-pretty">
                Your best sellers stand here once something sells.
              </p>
              <div className={styles.rail} />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
