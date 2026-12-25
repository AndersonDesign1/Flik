"use client";

import type { Ref } from "react";
import { useClaimName } from "@/components/landing/claim-name";
import type { GoodId } from "@/components/landing/goods";
import {
  feeOn,
  GOODS,
  keepOf,
  STORE_ADDRESS,
  usd,
} from "@/components/landing/goods";
import { slugify } from "@/lib/slugify";
import { cn } from "@/lib/utils";
import styles from "./sale.module.css";

/** What a number of sales adds up to, in cents. */
export function sumOf(ids: readonly GoodId[]) {
  let fee = 0;
  let kept = 0;
  for (const id of ids) {
    fee += feeOn(GOODS[id].price);
    kept += keepOf(GOODS[id].price);
  }
  return { fee, kept };
}

/**
 * The paper in the printer. It comes out foot first, so the newest sale is
 * always at the slot and the shop's name comes last. The scroll moves it and
 * writes the two sums, so it is drawn here as it ends.
 */
export function Receipt({
  ref,
  sales,
}: {
  ref: Ref<HTMLDivElement>;
  /** First sold first. */
  sales: readonly GoodId[];
}) {
  const typed = useClaimName().trim();
  const { fee, kept } = sumOf(sales);
  return (
    <div
      aria-hidden="true"
      className={cn(styles.paper, "font-mono tabular-nums")}
      ref={ref}
    >
      <div className={styles.top}>
        <p className={cn(styles.store, "font-display truncate")}>
          {typed || "Ada"}
        </p>
        <p className="line-clamp-1">
          {STORE_ADDRESS}
          {slugify(typed) || "ada"}
        </p>
      </div>
      {sales.toReversed().map((id) => (
        <p className={styles.row} data-row key={id}>
          <span>{GOODS[id].name}</span>
          <span>{usd(GOODS[id].price)}</span>
        </p>
      ))}
      <div className={styles.foot} data-foot>
        <p className={styles.row}>
          <span>Flik fee, 7%</span>
          <span data-fee>−{usd(fee)}</span>
        </p>
        <p className={styles.keep}>You keep</p>
        <p className={styles.total} data-kept>
          {usd(kept)}
        </p>
        <p className={cn(styles.note, "text-balance")}>
          Sample receipt. No one was charged.
        </p>
      </div>
    </div>
  );
}
