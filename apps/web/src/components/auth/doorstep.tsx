"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { FlikLogo } from "@/components/brand/flik-logo";
import { Prop } from "@/components/landing/prop";
import type { PropName } from "@/components/landing/prop-sizes";
import { cn } from "@/lib/utils";
import styles from "./doorstep.module.css";

interface Mat {
  ground: string;
  mat: PropName;
  /** What's on the mat, and what's hidden under it. */
  thing?: PropName;
  under?: PropName;
}

const MATS: Record<string, Mat> = {
  "/demo": { ground: "bg-tint-sun", mat: "mat-home", thing: "slippers" },
  "/forgot-password": {
    ground: "bg-tint-blue",
    mat: "mat-key",
    under: "doorkey",
  },
  "/login": { ground: "bg-tint-violet", mat: "mat-back", thing: "sneakers" },
  "/signup": { ground: "bg-tint-peach", mat: "mat-in", thing: "boots" },
  "/verify": { ground: "bg-tint-pink", mat: "mat-post", thing: "post" },
  "/verify-email": { ground: "bg-tint-pink", mat: "mat-post", thing: "post" },
};

const SIZES = "(min-width: 1024px) 45vw, 272px";

/** Every account page stands on a doorstep, with a mat of its own. */
export function Doorstep({ children }: { children: ReactNode }) {
  const { ground, mat, thing, under } = MATS[usePathname()] ?? MATS["/login"];

  return (
    <div className={cn(styles.step, ground)}>
      <div className={cn(styles.floor, "text-tint-foreground")}>
        <Link className={styles.logo} href="/">
          <FlikLogo height={28} />
        </Link>
        <div aria-hidden className={styles.mat} key={mat}>
          {under ? (
            <div className={styles.under}>
              <Prop name={under} sizes="(min-width: 1024px) 20vw, 130px" />
            </div>
          ) : null}
          <div className={styles.lay}>
            <Prop name={mat} preload sizes={SIZES} />
            {thing ? (
              <div className={styles.thing}>
                <Prop
                  name={thing}
                  preload
                  sizes="(min-width: 1024px) 20vw, 130px"
                />
              </div>
            ) : null}
          </div>
        </div>
      </div>
      <main className={cn(styles.door, "bg-background text-foreground")}>
        <div className={styles.form}>{children}</div>
        <p className={cn(styles.foot, "text-caption text-muted-foreground")}>
          © {new Date().getFullYear()} Flik
        </p>
      </main>
    </div>
  );
}
