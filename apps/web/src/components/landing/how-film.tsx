"use client";

import type { ReactNode } from "react";
import { useRef } from "react";
import { Film } from "@/components/landing/film";
import { ease, useDrift } from "@/components/landing/scroll";
import { cn } from "@/lib/utils";
import styles from "./how-it-works.module.css";

/**
 * The film is let into the shelf's board, with the end of the title set in
 * its corner. It opens out to the full width of the window as you scroll.
 */
export function HowFilm({ children }: { children: ReactNode }) {
  const scope = useRef<HTMLDivElement>(null);

  useDrift(scope, (at) => {
    scope.current?.style.setProperty("--shut", `${1 - ease(at, 0.18, 0.55)}`);
  });

  return (
    <div className={styles.scene} ref={scope}>
      {children}
      <div className={styles.picture}>
        <div className={styles.window}>
          <Film
            label="A zip file lands on a shelf and turns into the Brand starter kit box. It gets a $29 price tag, stands in a store on a phone, a customer pays by card, and the receipt says you keep $26.97."
            name="first-sale"
            tall
          />
        </div>
        <span aria-hidden="true" className={cn(styles.corner, styles.inner)} />
        <span aria-hidden="true" className={cn(styles.corner, styles.outer)} />
      </div>
    </div>
  );
}
