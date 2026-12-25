"use client";

import type { ReactNode } from "react";
import { useRef } from "react";
import scene from "@/components/landing/scene.module.css";
import { ease, useSteps } from "@/components/landing/scroll";
import { Stops } from "@/components/landing/stops";
import { cn } from "@/lib/utils";
import styles from "./job.module.css";

/** Scenes play slowly enough to watch: about two seconds to a push. */
const PACE = 0.46;

/**
 * One job the tool does. The scene opens with the tool on its way; one push of
 * the scroll and the job is done, then the caption says what it means.
 */
export function Job({
  after,
  children,
  draw,
  ground,
  id,
  line,
  near = false,
  title,
}: {
  /** What's under the line: a button, a field. */
  after?: ReactNode;
  children: ReactNode;
  /** Gets how far the job is, from 0 to 1. */
  draw: (u: number) => void;
  ground: string;
  id: string;
  line: ReactNode;
  /** Shows the tool twice as big. */
  near?: boolean;
  title: ReactNode;
}) {
  const track = useRef<HTMLElement>(null);
  const caption = useRef<HTMLDivElement>(null);

  useSteps(
    track,
    1,
    (at) => {
      draw(at);
      if (caption.current) {
        const seen = ease(at, 0.74, 1);
        caption.current.style.opacity = seen.toFixed(3);
        caption.current.style.visibility = seen > 0.01 ? "visible" : "hidden";
      }
    },
    PACE
  );

  return (
    <section
      aria-labelledby={`${id}-title`}
      className={styles.track}
      id={id}
      ref={track}
    >
      <Stops steps={1} />
      <div className={cn(styles.stage, styles.over, ground)} data-screen>
        <div className={styles.words}>
          <h2
            className={cn(scene.giant, styles.title, "font-display")}
            id={`${id}-title`}
          >
            {title}
          </h2>
          <div
            className={cn(
              styles.line,
              "relative z-10 flex flex-col items-start gap-5"
            )}
            ref={caption}
          >
            <p className="text-body-lg text-pretty">{line}</p>
            {after}
          </div>
        </div>
        <div className={cn(styles.arena, near && styles.near)}>{children}</div>
      </div>
    </section>
  );
}
