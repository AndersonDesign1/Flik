"use client";

import { useRef, useState } from "react";
import { Compartment, Words } from "@/components/landing/everything-parts";
import { useTurn } from "@/components/landing/everything-turn";
import type { GoodId } from "@/components/landing/goods";
import { GOODS, usd } from "@/components/landing/goods";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import styles from "./everything.module.css";

const ASKED: GoodId[] = ["cass", "can", "font"];

function Slip({ id, yes }: { id: GoodId; yes: boolean }) {
  return (
    <>
      <p>Refund asked</p>
      <p>{GOODS[id].name}</p>
      <p className="text-title-1 tabular-nums">{usd(GOODS[id].price)}</p>
      <p
        className={cn(
          styles.stamp,
          "font-display text-title-2 border-shelf text-shelf"
        )}
        data-yes={yes || undefined}
      >
        {yes ? "Refunded" : ""}
      </p>
    </>
  );
}

export function Refund() {
  const scope = useRef<HTMLElement>(null);
  /** How many have been dealt with, which also says whose turn it is. */
  const [turn, setTurn] = useState(0);
  const [yes, setYes] = useState(false);
  const [short, setShort] = useState(false);
  const [say, setSay] = useState("");
  const id = ASKED[turn % ASKED.length];

  const take = useTurn(scope, {
    before: () => setShort(true),
    play: () => setShort(false),
  });

  const press = () => {
    take();
    setShort(false);
    if (yes) {
      const next = ASKED[(turn + 1) % ASKED.length];
      setTurn(turn + 1);
      setYes(false);
      setSay(`Refund asked: ${GOODS[next].name}, ${usd(GOODS[next].price)}.`);
      return;
    }
    setYes(true);
    setSay(`${usd(GOODS[id].price)} refunded.`);
  };

  return (
    <Compartment area="refund" className="bg-tint-peach" ref={scope}>
      <Words className={styles.half} title="Refunds on your terms">
        You set the policy. Say yes, and Flik returns the money.
      </Words>
      <div
        className={cn(styles.slip, "font-mono")}
        data-short={short || undefined}
      >
        {turn > 0 ? (
          <div
            aria-hidden
            className={cn(styles.sheet, styles.old)}
            key={`old${turn}`}
          >
            <Slip id={ASKED[(turn - 1) % ASKED.length]} yes />
          </div>
        ) : null}
        <div
          className={cn(styles.sheet, turn > 0 && styles.fresh)}
          key={`new${turn}`}
        >
          <Slip id={id} yes={yes} />
        </div>
        <Button className={cn(styles.approve, "h-11")} onClick={press}>
          {yes ? "Next request" : "Approve"}
        </Button>
      </div>
      <p className="sr-only" role="status">
        {say}
      </p>
    </Compartment>
  );
}
