"use client";

import { useId } from "react";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import styles from "./slider.module.css";

/** A number to drag, with its name and its value above it. */
export function Slider({
  className,
  label,
  max,
  min,
  onChange,
  step = 1,
  text,
  value,
}: {
  className?: string;
  label: string;
  max: number;
  min: number;
  onChange: (value: number) => void;
  step?: number;
  /** The value in words, like "$29". */
  text: string;
  value: number;
}) {
  const id = useId();
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <Label htmlFor={id}>{label}</Label>
        <span aria-hidden className="font-semibold tabular-nums">
          {text}
        </span>
      </div>
      <input
        aria-valuetext={text}
        className={cn(styles.range, className)}
        id={id}
        max={max}
        min={min}
        onChange={(event) => onChange(event.target.valueAsNumber)}
        step={step}
        style={
          {
            "--fill": `${((value - min) / (max - min)) * 100}%`,
          } as React.CSSProperties
        }
        type="range"
        value={value}
      />
    </div>
  );
}
