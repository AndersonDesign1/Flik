"use client";

import Link from "next/link";
import { useRef } from "react";
import { Prop } from "@/components/landing/prop";
import scene from "@/components/landing/scene.module.css";
import screen from "@/components/landing/screen.module.css";
import { ease, useDrift } from "@/components/landing/scroll";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import styles from "./pricing.module.css";

/** A fork comes in for the rest of the cake. */
export function LastBite() {
  const scope = useRef<HTMLElement>(null);
  const fork = useRef<HTMLDivElement>(null);

  useDrift(scope, (at) => {
    if (fork.current) {
      const away = 1 - ease(at, 0.12, 0.5);
      fork.current.style.transform = `translate3d(${(away * 28).toFixed(2)}%, ${(away * -10).toFixed(2)}%, 0) rotate(${(away * 14).toFixed(2)}deg)`;
    }
  });

  return (
    <section
      className={cn(
        screen.screen,
        styles.end,
        "bg-tint-pink text-tint-foreground"
      )}
      data-screen
      ref={scope}
    >
      <h2 className={cn(scene.giant, styles.title, "font-display")}>
        <span>The rest</span>
        <span>is yours</span>
      </h2>
      <Button asChild size="lg">
        <Link href="/signup">Start free</Link>
      </Button>
      <div aria-hidden className={styles.fork} ref={fork}>
        <Prop name="cakefork" sizes="(min-width: 1024px) 52vw, 86vw" />
      </div>
    </section>
  );
}
