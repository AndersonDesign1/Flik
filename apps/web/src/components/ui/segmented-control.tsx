"use client";

import type { Icon } from "@phosphor-icons/react";
import { motion, useReducedMotion } from "motion/react";
import { useId } from "react";
import { DURATION, EASING } from "@/lib/design-system";
import { cn } from "@/lib/utils";

export interface SegmentedOption<T extends string> {
  /** Shown before the label. Keep the label too, so the option has a name. */
  icon?: Icon;
  label: string;
  value: T;
}

/**
 * A muted track with a card pill that slides to the chosen option. Each
 * option is a toggle button, so screen readers hear which one is on.
 * Keep it to five options or fewer.
 */
export function SegmentedControl<T extends string>({
  className,
  disabled,
  label,
  onChange,
  options,
  value,
}: {
  className?: string;
  disabled?: boolean;
  label: string;
  onChange: (value: T) => void;
  options: SegmentedOption<T>[];
  value: T;
}) {
  const pillId = useId();
  const reduce = useReducedMotion();

  return (
    <fieldset
      className={cn(
        "bg-muted m-0 inline-flex min-w-0 items-center gap-0.5 rounded-lg border-0 p-0.5",
        className
      )}
      disabled={disabled}
    >
      <legend className="sr-only">{label}</legend>
      {options.map((option) => {
        const on = option.value === value;
        return (
          <button
            aria-pressed={on}
            className={cn(
              "focus-visible:ring-ring relative h-11 min-w-11 rounded-md px-3 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none disabled:opacity-50 sm:h-7",
              on
                ? "text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
            key={option.value}
            onClick={() => onChange(option.value)}
            type="button"
          >
            {on ? (
              <motion.span
                aria-hidden
                className="bg-card ring-border absolute inset-0 rounded-md shadow-xs ring-1"
                layoutId={pillId}
                transition={
                  reduce
                    ? { duration: 0 }
                    : { duration: DURATION.normal, ease: EASING.inOut }
                }
              />
            ) : null}
            <span className="relative inline-flex items-center gap-1.5">
              {option.icon ? (
                <option.icon aria-hidden className="size-3.5 shrink-0" />
              ) : null}
              {option.label}
            </span>
          </button>
        );
      })}
    </fieldset>
  );
}
