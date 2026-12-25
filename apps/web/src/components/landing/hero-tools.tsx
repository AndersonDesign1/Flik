"use client";

import type { ReactNode } from "react";
import { useRef } from "react";
import { Prop } from "@/components/landing/prop";
import type { PropName } from "@/components/landing/prop-sizes";
import { useDrift } from "@/components/landing/scroll";
import { cn } from "@/lib/utils";
import styles from "./hero.module.css";

/** Left to right. `far` is how much further than the page each one moves. */
const TOOLS: { far: number; name: PropName }[] = [
  { far: 0.1, name: "spray" },
  { far: 0.03, name: "zines" },
  { far: 0.06, name: "camera" },
  { far: 0.14, name: "pencil" },
];

/** The headline stands on the shelf, with the tools that made what's on it. */
export function HeroTools({ children }: { children: ReactNode }) {
  const scope = useRef<HTMLDivElement>(null);
  const tools = useRef<HTMLDivElement>(null);
  const phones = useRef<HTMLDivElement>(null);

  // The page opens halfway through the hero's way past the window.
  useDrift(scope, (at) => {
    const gone = Math.max(0, at - 0.5) * 2;
    for (const [index, tool] of [
      ...(tools.current?.children ?? []),
    ].entries()) {
      (tool as HTMLElement).style.transform =
        `translate3d(${(gone * TOOLS[index].far * 340).toFixed(2)}%, 0, 0)`;
    }
    if (phones.current) {
      phones.current.style.transform = `rotate(${(Math.sin(gone * 6) * (1 - gone) * 5).toFixed(2)}deg)`;
    }
  });

  return (
    <div className={styles.set} ref={scope}>
      {children}
      <div aria-hidden className={styles.phones} ref={phones}>
        <Prop
          className={styles.put}
          name="headphones"
          preload
          sizes="(min-width: 1024px) 360px, 40vw"
        />
      </div>
      <div aria-hidden className={styles.tools} ref={tools}>
        {TOOLS.map(({ name }, index) => (
          <div className={cn(styles.tool, styles[name])} key={name}>
            <Prop
              className={styles.put}
              name={name}
              preload={index > 0}
              sizes="(min-width: 1024px) 420px, 45vw"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
