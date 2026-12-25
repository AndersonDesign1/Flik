import type { Ref } from "react";
import { Prop } from "@/components/landing/prop";
import { PROP_SIZES } from "@/components/landing/prop-sizes";
import { cn } from "@/lib/utils";
import styles from "./pocket-tool.module.css";
import type { Arm } from "./tool";
import { ARMS, BODY, FAN, folded } from "./tool";

const units = (value: number) => `calc(var(--u) * ${value.toFixed(3)})`;

const tall = (name: keyof typeof PROP_SIZES, wide: number) =>
  (wide * PROP_SIZES[name][1]) / PROP_SIZES[name][0];

const SIZES = "(min-width: 1024px) 60vw, 100vw";

/** The whole tool with every arm on its pin. `spread` folds them out. */
export function PocketTool({
  className,
  ref,
}: {
  className?: string;
  ref?: Ref<HTMLDivElement>;
}) {
  const high = tall("tool-body", BODY.units);
  return (
    <div
      aria-hidden
      className={cn(styles.tool, className)}
      ref={ref}
      style={{ height: units(high), width: units(BODY.units) }}
    >
      {FAN.map(({ arm, open, pin }) => {
        const { pin: hole, units: wide } = ARMS[arm];
        const long = tall(`tool-${arm}`, wide);
        return (
          <div
            className={styles.arm}
            data-arm={arm}
            key={arm}
            style={{
              left: units(BODY[pin].x * BODY.units),
              top: units(BODY[pin].y * high),
              transform: `rotate(${open}deg)`,
            }}
          >
            <div
              className={styles.arm}
              style={{
                left: units(-hole.x * wide),
                top: units(-hole.y * long),
                width: units(wide),
              }}
            >
              <Prop name={`tool-${arm}`} preload sizes={SIZES} />
            </div>
          </div>
        );
      })}
      <div className={styles.body}>
        <Prop name="tool-body" preload sizes={SIZES} />
      </div>
    </div>
  );
}

/** Folds the arms out: each gets its own share, from 0 (away) to 1 (out). */
export function spread(
  tool: HTMLElement | null,
  share: (index: number) => number
) {
  for (const [index, { open, pin }] of FAN.entries()) {
    const arm = tool?.children[index];
    if (arm instanceof HTMLElement) {
      const from = folded(pin);
      arm.style.transform = `rotate(${(from + (open - from) * share(index)).toFixed(2)}deg)`;
    }
  }
}

/** The tool in someone's hand with one arm out, ready to work. */
export function Held({ arm, ref }: { arm: Arm; ref?: Ref<HTMLDivElement> }) {
  const { pin, tip, units: wide } = ARMS[arm];
  const long = tall(`tool-${arm}`, wide);
  const high = tall("tool-body", BODY.units);
  // The pin's place, seen from the tip.
  const x = (pin.x - tip.x) * wide;
  const y = (pin.y - tip.y) * long;
  return (
    <div aria-hidden className={styles.hand} ref={ref}>
      <div
        className={styles.held}
        style={{
          left: units(-tip.x * wide),
          top: units(-tip.y * long),
          width: units(wide),
        }}
      >
        <Prop name={`tool-${arm}`} sizes={SIZES} />
      </div>
      <div
        className={styles.held}
        style={{
          left: units(x - BODY.right.x * BODY.units),
          top: units(y - BODY.right.y * high),
          width: units(BODY.units),
        }}
      >
        <Prop name="tool-body" sizes={SIZES} />
      </div>
    </div>
  );
}

export interface Grip {
  turn: number;
  /** Where the working end is, in percent of the arena. */
  x: number;
  y: number;
}

export function hold(hand: HTMLElement | null, { turn, x, y }: Grip) {
  if (hand) {
    hand.style.transform = `translate3d(${x.toFixed(2)}%, ${y.toFixed(2)}%, 0) rotate(${turn.toFixed(2)}deg)`;
  }
}

export const between = (from: Grip, to: Grip, u: number): Grip => ({
  turn: from.turn + (to.turn - from.turn) * u,
  x: from.x + (to.x - from.x) * u,
  y: from.y + (to.y - from.y) * u,
});
