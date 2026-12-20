"use client";

import type { Icon, IconProps } from "@phosphor-icons/react";
import { CheckIcon, CopyIcon } from "@phosphor-icons/react/ssr";
import {
  AnimatePresence,
  motion,
  useAnimate,
  useReducedMotion,
} from "motion/react";
import { useEffect } from "react";

import { cn } from "@/lib/utils";

/**
 * The seven icon movements in the Flik design system. Each plays once when
 * the control around the icon is hovered, focused or pressed.
 */
export type IconMovement =
  "turn" | "nudge" | "lift" | "drop" | "ring" | "spin" | "flip";

const SPRING = { type: "spring", stiffness: 420, damping: 22 } as const;
const CONTROL = "button, a, [role='menuitem'], [role='option'], [role='tab']";

const enter: Record<
  Exclude<IconMovement, "flip">,
  Record<string, number | number[]>
> = {
  turn: { rotate: 90 },
  nudge: { x: 3 },
  lift: { y: -2 },
  drop: { y: 2 },
  ring: { rotate: [0, 14, -10, 5, 0] },
  spin: { rotate: [0, 360] },
};
const rest = { rotate: 0, x: 0, y: 0 };

type AnimatedIconProps = IconProps & {
  icon: Icon;
  movement: IconMovement;
};

/**
 * Wraps a Phosphor icon so it moves with its control. It listens to the
 * nearest button or link, so the whole control triggers it, never the icon
 * alone. With reduced motion on it stays still.
 */
function AnimatedIcon({
  icon: IconComponent,
  movement,
  className,
  ...props
}: AnimatedIconProps) {
  const [scope, animate] = useAnimate<HTMLSpanElement>();
  const reduce = useReducedMotion();

  useEffect(() => {
    const control = scope.current?.closest(CONTROL);
    if (!control || reduce) {
      return;
    }
    if (movement === "flip") {
      const sync = () =>
        animate(
          scope.current,
          {
            rotate: control.getAttribute("aria-expanded") === "true" ? 180 : 0,
          },
          SPRING
        );
      sync();
      const observer = new MutationObserver(sync);
      observer.observe(control, {
        attributeFilter: ["aria-expanded", "data-popup-open"],
      });
      return () => observer.disconnect();
    }
    const play = () => {
      const keyframed = movement === "ring" || movement === "spin";
      animate(
        scope.current,
        enter[movement],
        keyframed ? { duration: 0.45, ease: [0.25, 1, 0.5, 1] } : SPRING
      );
    };
    const settle = () => {
      if (movement === "ring" || movement === "spin") {
        return;
      }
      animate(scope.current, rest, SPRING);
    };
    const onFocus = (event: Event) => {
      if ((event.target as Element).matches(":focus-visible")) {
        play();
      }
    };
    control.addEventListener("pointerenter", play);
    control.addEventListener("pointerleave", settle);
    control.addEventListener("focusin", onFocus);
    control.addEventListener("focusout", settle);
    return () => {
      control.removeEventListener("pointerenter", play);
      control.removeEventListener("pointerleave", settle);
      control.removeEventListener("focusin", onFocus);
      control.removeEventListener("focusout", settle);
    };
  }, [animate, movement, reduce, scope]);

  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0",
        movement === "ring" && "origin-[50%_12%]",
        className
      )}
      data-slot="animated-icon"
      ref={scope}
    >
      <IconComponent className="size-full" {...props} />
    </span>
  );
}

/**
 * Copy turns into a check for as long as `copied` is true. With reduced
 * motion the two simply cross-fade.
 */
function CopySwapIcon({
  copied,
  className,
}: {
  copied: boolean;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const hidden = reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6 };
  const shown = { opacity: 1, scale: 1 };
  return (
    <span
      aria-hidden="true"
      className={cn("relative inline-grid size-4 shrink-0", className)}
      data-slot="copy-swap-icon"
    >
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          animate={shown}
          className="col-start-1 row-start-1 inline-flex"
          exit={hidden}
          initial={hidden}
          key={copied ? "check" : "copy"}
          transition={reduce ? { duration: 0.15 } : SPRING}
        >
          {copied ? (
            <CheckIcon className="text-success size-full" weight="bold" />
          ) : (
            <CopyIcon className="size-full" />
          )}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

export { AnimatedIcon, CopySwapIcon };
