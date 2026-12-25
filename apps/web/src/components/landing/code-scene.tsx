"use client";

import type { FormEvent } from "react";
import { useRef, useState } from "react";
import { Roll } from "@/components/landing/everything-roll";
import { GOODS, usd } from "@/components/landing/goods";
import { Prop } from "@/components/landing/prop";
import { ease, useSteps } from "@/components/landing/scroll";
import { Stops } from "@/components/landing/stops";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import styles from "./code-scene.module.css";
import scene from "./scene.module.css";

const CODE = "SHELF25";
const FULL = GOODS.font.price;
const LESS = FULL * 0.75;

/** Scissors take a quarter off the tag, and the price drops with it. */
export function DiscountCode() {
  const track = useRef<HTMLDivElement>(null);
  const tag = useRef<HTMLDivElement>(null);
  const scissors = useRef<HTMLDivElement>(null);
  const [typed, setTyped] = useState(CODE);
  const [right, setRight] = useState(true);
  const [cut, setCut] = useState(false);
  const [say, setSay] = useState("");
  const on = right && cut;

  useSteps(
    track,
    1,
    (at) => {
      const come = ease(at, 0, 0.42);
      const shut = ease(at, 0.36, 0.58);
      const leave = ease(at, 0.62, 1);
      const open = (1 - shut) * 17 + leave * 11;
      const { style } = scissors.current ?? {};
      if (style) {
        style.transform = `translate3d(${((1 - come) * 62 + leave * 44).toFixed(2)}%, 0, 0) rotate(${(leave * -14).toFixed(2)}deg)`;
        style.setProperty("--open", `${open.toFixed(2)}deg`);
      }
      tag.current?.style.setProperty("--fall", ease(at, 0.56, 0.96).toFixed(4));
      setCut(at > 0.57);
    },
    0.5
  );

  const use = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const match = typed.trim().toUpperCase() === CODE;
    setRight(match);
    setSay(
      match
        ? `${CODE} takes 25% off. It’s now ${usd(LESS, true)}.`
        : `That code isn’t on this shelf. Try ${CODE}.`
    );
  };

  return (
    <div
      className={cn(scene.track, "text-tint-foreground")}
      data-screen
      ref={track}
    >
      <Stops steps={1} />
      <div
        className={cn(scene.stage, scene.over, styles.stage, "bg-tint-peach")}
      >
        <h3 className={cn(scene.giant, styles.words, "font-display")}>
          <span>A code </span>
          <span>drops </span>
          <span>the price</span>
        </h3>
        <div
          className={styles.tag}
          data-on={on || undefined}
          data-whole={right ? undefined : true}
          ref={tag}
        >
          <span aria-hidden className={styles.cord} />
          <div className={styles.paper}>
            <p className="text-label md:text-body font-medium">
              {GOODS.font.name}
            </p>
            <Roll
              className={cn(styles.now, "font-display")}
              value={usd(on ? LESS : FULL, true)}
            />
          </div>
          <p className={cn(styles.strip, "font-display tabular-nums")}>
            25% off
          </p>
        </div>
        <div aria-hidden className={styles.scissors} ref={scissors}>
          <Prop name="scissors-a" sizes="(min-width: 1024px) 560px, 80vw" />
          <Prop name="scissors-b" sizes="(min-width: 1024px) 560px, 80vw" />
        </div>
        <div className={styles.offer}>
          <p className="text-body lg:text-body-lg text-pretty">
            Take off a percentage or a fixed amount. On Pro and Business.
          </p>
          <form className={styles.entry} onSubmit={use}>
            <Label className="sr-only" htmlFor="landing-code">
              Discount code
            </Label>
            <div className="text-foreground min-w-0 flex-1 font-mono">
              <Input
                autoCapitalize="characters"
                autoComplete="off"
                className="sm:h-11"
                id="landing-code"
                maxLength={12}
                onChange={(event) => setTyped(event.target.value)}
                spellCheck={false}
                value={typed}
              />
            </div>
            <Button className="h-11" type="submit">
              Use code
            </Button>
          </form>
          <p className="text-body-sm min-h-10" role="status">
            {say || "Try it on Oda Grotesk."}
          </p>
        </div>
      </div>
    </div>
  );
}
