"use client";

import { useClaimName } from "@/components/landing/claim-name";
import { ShelfLabel } from "@/components/landing/shelf-slot";
import { cn } from "@/lib/utils";
import styles from "./named-box.module.css";

const SPACES = /\s+/u;

/** Longer words get smaller type, so the name always fits the front. */
function printSize(name: string) {
  const words = name.split(SPACES);
  const longest = Math.max(...words.map((word) => word.length));
  return Math.max(6, Math.min(24, 125 / longest, 72 / words.length));
}

/** The empty space on the last shelf. Type a name and its box is set down. */
export function NamedBox({ className }: { className?: string }) {
  const name = useClaimName().trim().slice(0, 40);
  return (
    <li className={cn("flex flex-col justify-end", className)}>
      <div aria-hidden className={styles.space} data-taken={name !== ""}>
        <div className={styles.outline} />
        <div className={styles.box}>
          <div className={styles.shadow} />
          <div className={styles.side}>
            <span>{name}</span>
          </div>
          <div
            className={styles.front}
            style={{ "--print": printSize(name) } as React.CSSProperties}
          >
            <span>{name}</span>
          </div>
        </div>
      </div>
      <div className={styles.rail}>
        <ShelfLabel name={name || "Your name here"} />
      </div>
    </li>
  );
}
