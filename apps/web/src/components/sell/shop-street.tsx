import type { ReactNode } from "react";
import { Prop } from "@/components/landing/prop";
import { cn } from "@/lib/utils";
import styles from "./shop-street.module.css";

/** Places on the picture of the shop (scripts/assets/street.py), in percent. */
const BOARD = { height: "18%", left: "7%", top: "8.6%", width: "86%" };
const OPENING = {
  height: "51.06%",
  left: "11.49%",
  top: "45.16%",
  width: "77.02%",
};

const SIZES = "(min-width: 1024px) 42vw, 240px";

/**
 * Your shop from across the street while you set it up. The board takes the
 * name as you type it, and the shutter goes up a bit with every step.
 */
export function ShopStreet({
  children,
  name,
  open,
}: {
  children: ReactNode;
  name?: string;
  /** How far up the shutter is, from 0 to 1. */
  open: number;
}) {
  const sign = name?.trim() || "Your name here";
  return (
    <div className={cn(styles.street, "bg-tint-sun")}>
      <div aria-hidden className={styles.shop}>
        <div className={styles.pavement} />
        <div className={styles.front}>
          <Prop name="shopfront" preload sizes={SIZES} />
          <div className={cn(styles.board, "font-display")} style={BOARD}>
            <span
              className={cn(!name?.trim() && "opacity-40")}
              style={
                {
                  "--letters": Math.max(6, sign.length),
                } as React.CSSProperties
              }
            >
              {sign}
            </span>
          </div>
          <div className={styles.opening} style={OPENING}>
            <div
              className={styles.shutter}
              style={{ transform: `translateY(${-open * 100}%)` }}
            >
              <Prop name="shutter" preload sizes={SIZES} />
            </div>
          </div>
        </div>
      </div>
      <div className={cn(styles.form, "bg-background text-foreground")}>
        <div className={styles.fit}>{children}</div>
      </div>
    </div>
  );
}
