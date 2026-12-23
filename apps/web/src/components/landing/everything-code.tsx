"use client";

import type { FormEvent } from "react";
import { useRef, useState } from "react";
import { Compartment, Words } from "@/components/landing/everything-parts";
import { Roll } from "@/components/landing/everything-roll";
import { act, SWING, useTurn } from "@/components/landing/everything-turn";
import { GOODS, usd } from "@/components/landing/goods";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import styles from "./everything.module.css";

const CODE = "SHELF25";
const FULL = GOODS.font.price;
const LESS = FULL * 0.75;

export function DiscountCode() {
  const scope = useRef<HTMLElement>(null);
  const tag = useRef<HTMLDivElement>(null);
  const [typed, setTyped] = useState(CODE);
  const [on, setOn] = useState(true);
  const [say, setSay] = useState("");

  const swing = () => act(tag.current, SWING, { duration: 1000 });
  const take = useTurn(scope, {
    before: () => setOn(false),
    play: () => {
      setOn(true);
      swing();
    },
  });

  const use = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    take();
    const right = typed.trim().toUpperCase() === CODE;
    setOn(right);
    setSay(
      right
        ? `${CODE} takes 25% off. It’s now ${usd(LESS, true)}.`
        : `That code isn’t on this shelf. Try ${CODE}.`
    );
    if (right) {
      swing();
    }
  };

  return (
    <Compartment
      area="code"
      className="bg-tint-pink"
      label="Pro and Business"
      ref={scope}
    >
      <Words className={styles.codeWords} title="A code drops the price">
        Take off a percentage or a fixed amount.
      </Words>
      <form className={styles.entry} onSubmit={use}>
        <Label className="sr-only" htmlFor="landing-code">
          Discount code
        </Label>
        <div className="font-mono">
          <Input
            autoCapitalize="characters"
            autoComplete="off"
            className="sm:h-11"
            id="landing-code"
            maxLength={12}
            onChange={(event) => {
              take();
              setTyped(event.target.value);
            }}
            onFocus={take}
            spellCheck={false}
            value={typed}
          />
        </div>
        <Button className="h-11" type="submit">
          Use code
        </Button>
        <p className="text-caption col-span-full" role="status">
          {say || "Try it on Oda Grotesk."}
        </p>
      </form>
      <div className={styles.hang} data-on={on || undefined} ref={tag}>
        <span aria-hidden className={styles.cord} />
        <div className={styles.price}>
          <p className="text-label">{GOODS.font.name}</p>
          <p
            aria-hidden={!on}
            className={cn(styles.was, "text-title-2 tabular-nums")}
          >
            <s>{usd(FULL, true)}</s>
          </p>
          <Roll
            className={cn(styles.now, "font-display")}
            value={usd(on ? LESS : FULL, true)}
          />
          <p
            aria-hidden={!on}
            className={cn(styles.off, "text-code font-mono")}
          >
            25% off
          </p>
        </div>
      </div>
    </Compartment>
  );
}
