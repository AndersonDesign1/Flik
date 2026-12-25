"use client";

import Link from "next/link";
import { useRef } from "react";
import scene from "@/components/landing/scene.module.css";
import screen from "@/components/landing/screen.module.css";
import { ease, useDrift } from "@/components/landing/scroll";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { PocketTool, spread } from "./pocket-tool";
import styles from "./scenes.module.css";

/** The tool folds itself away as the page comes to an end. */
export function Closing() {
  const scope = useRef<HTMLElement>(null);
  const tool = useRef<HTMLDivElement>(null);

  useDrift(scope, (at) => {
    spread(
      tool.current,
      (index) => 1 - ease(at, 0.16 + index * 0.05, 0.3 + index * 0.05)
    );
  });

  return (
    <section
      className={cn(
        screen.screen,
        styles.away,
        "bg-tint-violet text-tint-foreground"
      )}
      data-screen
      ref={scope}
    >
      <div className={cn(styles.top, "flex flex-col items-start gap-6")}>
        <h2 className={cn(scene.giant, styles.headline, "font-display")}>
          <span>Pocket</span>
          <span>it</span>
        </h2>
        <Button asChild size="lg">
          <Link href="/signup">Start selling</Link>
        </Button>
      </div>
      <div className={styles.pocket}>
        <PocketTool ref={tool} />
      </div>
    </section>
  );
}
