"use client";

import type { FormEvent } from "react";
import { useRef, useState } from "react";
import { Roll } from "@/components/landing/everything-roll";
import { GOODS, usd } from "@/components/landing/goods";
import { useDrift } from "@/components/landing/scroll";
import { hang, swing } from "@/components/landing/swing";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import styles from "./everything.module.css";

const CODE = "SHELF25";
const FULL = GOODS.font.price;
const LESS = FULL * 0.75;

/** A big tag on a string from the shelf above. The right code marks it down. */
export function DiscountCode() {
  const scope = useRef<HTMLDivElement>(null);
  const tag = useRef<HTMLDivElement>(null);
  const [typed, setTyped] = useState(CODE);
  const [on, setOn] = useState(true);
  const [say, setSay] = useState("");

  useDrift(scope, (at) => {
    hang(tag.current, swing(at, 0.05, 0.6, 7));
  });

  const use = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const right = typed.trim().toUpperCase() === CODE;
    setOn(right);
    setSay(
      right
        ? `${CODE} takes 25% off. It’s now ${usd(LESS, true)}.`
        : `That code isn’t on this shelf. Try ${CODE}.`
    );
  };

  return (
    <div className={styles.code} ref={scope}>
      <div className={styles.hang} data-on={on || undefined} ref={tag}>
        <span aria-hidden className={styles.cord} />
        <div className={styles.price}>
          <p className="text-label md:text-body font-medium">
            {GOODS.font.name}
          </p>
          <p
            aria-hidden={!on}
            className={cn(styles.was, "text-title-1 tabular-nums")}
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
      <div className={styles.offer}>
        <h3 className="font-display text-title-1 lg:text-display-md text-balance">
          A code drops the price
        </h3>
        <p className="text-body-sm lg:text-body text-shelf-muted mt-1.5">
          Take off a percentage or a fixed amount.
        </p>
        <p className="mt-3">
          <span className="bg-card text-foreground text-label rounded-sm px-2 py-0.5">
            Pro and Business
          </span>
        </p>
        <form className={styles.entry} onSubmit={use}>
          <Label className="sr-only" htmlFor="landing-code">
            Discount code
          </Label>
          <div className="text-foreground font-mono">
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
          <p className="text-caption text-shelf-muted" role="status">
            {say || "Try it on Oda Grotesk."}
          </p>
        </form>
      </div>
    </div>
  );
}
