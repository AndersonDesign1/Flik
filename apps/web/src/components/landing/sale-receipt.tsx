"use client";

import Image from "next/image";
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

export interface Slip {
  id: GoodId;
  /** What all the sample sales so far leave you with, in cents. */
  kept: number;
  /** How many cards the printer has taken. 0 is the sample it starts with. */
  sales: number;
}

/** The paper hanging from the printer: one sample sale and what's left of it. */
export function Receipt({
  ref,
  slip,
  total,
}: {
  ref: Ref<HTMLElement>;
  slip: Slip;
  total: Ref<HTMLParagraphElement>;
}) {
  const typed = useClaimName().trim();
  const { name, price } = GOODS[slip.id];
  const [dollars, cents] = usd(keepOf(price)).split(".");
  return (
    <article
      aria-label="Sample receipt"
      className={cn(styles.paper, "font-mono tabular-nums")}
      ref={ref}
    >
      <div className={styles.top}>
        <div className={styles.dots}>
          {[124, 74].map((dots) => (
            <Image
              alt=""
              data-dots={dots}
              height={dots}
              key={dots}
              loading="eager"
              src={`/landing/receipt/${slip.id}-${dots}.png`}
              unoptimized
              width={dots}
            />
          ))}
        </div>
        <p className={cn(styles.store, "font-display truncate")}>
          {typed || "Ada"}
        </p>
        <p className={cn(styles.address, "line-clamp-2")}>
          {STORE_ADDRESS}
          <wbr />
          {slugify(typed) || "ada"}
        </p>
      </div>
      <p className={styles.row}>
        <span>{name}</span>
        <span>{usd(price)}</span>
      </p>
      <p className={styles.row}>
        <span>Flik fee, 7%</span>
        <span>−{usd(feeOn(price))}</span>
      </p>
      <p className={styles.label}>You keep</p>
      <p className={styles.total} ref={total}>
        {dollars}
        <span className={styles.point}>.</span>
        {cents}
      </p>
      <p className={cn(styles.note, "text-balance")}>
        {slip.sales > 1
          ? `${slip.sales} sample sales, you keep ${usd(slip.kept)}.`
          : "Sample receipt. No one was charged."}
      </p>
    </article>
  );
}
