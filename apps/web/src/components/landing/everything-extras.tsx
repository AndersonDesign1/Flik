"use client";

import { useRef, useState } from "react";
import {
  Compartment,
  Standing,
  Words,
} from "@/components/landing/everything-parts";
import { act, SWING, useTurn } from "@/components/landing/everything-turn";
import styles from "./everything.module.css";

/** Two products on one tray, with one price on its front. */
export function Bundle() {
  const scope = useRef<HTMLElement>(null);
  const [apart, setApart] = useState(false);
  useTurn(scope, {
    before: () => setApart(true),
    play: () => setApart(false),
  });
  return (
    <Compartment
      area="bundle"
      className="bg-tint-sand"
      label="Pro and Business"
      ref={scope}
    >
      <Words className={styles.half} title="Sell two as one">
        Tie them in a bundle, or offer one more at checkout.
      </Words>
      <div className={styles.tray} data-apart={apart || undefined}>
        <Standing id="box" />
        <Standing id="font" />
        <p className="text-body bg-shelf text-shelf-foreground">
          Both for <b className="text-title-2 tabular-nums">$45</b>
        </p>
      </div>
    </Compartment>
  );
}

/** A ticket with the other person's part torn off. */
export function Affiliates() {
  const scope = useRef<HTMLElement>(null);
  const [whole, setWhole] = useState(false);
  useTurn(scope, {
    before: () => setWhole(true),
    play: () => setWhole(false),
  });
  return (
    <Compartment area="share" label="Pro and Business" ref={scope}>
      <Words title="Let others sell it too">
        They share a link and earn a cut. This is a sample split.
      </Words>
      <div className={styles.ticket} data-whole={whole || undefined}>
        <p className="text-body-sm">
          You
          <b className="font-display text-display-md xl:text-display-lg">80%</b>
        </p>
        <p className="text-body-sm">
          Them
          <b className="font-display text-title-1 xl:text-display-md">20%</b>
        </p>
      </div>
    </Compartment>
  );
}

const KEYS = [
  { cut: "v10h9v8h-9", fill: "var(--violet-300)", name: "Mina" },
  { cut: "v7h7v7h-7v7h9v6h-9", fill: "var(--tint-peach)", name: "Tobi" },
  { cut: "v6h9v13h-9", fill: "var(--tint-pink)", name: "Jo" },
  { cut: "v8h6v6h-6v5h10v7h-10", fill: "var(--tint-blue)", name: "API" },
];

export function Team() {
  const scope = useRef<HTMLElement>(null);
  const rack = useRef<HTMLUListElement>(null);
  useTurn(scope, {
    play: () => {
      for (const [place, key] of [
        ...(rack.current?.children ?? []),
      ].entries()) {
        act(key, SWING, { delay: place * 90, duration: 900 });
      }
    },
  });
  return (
    <Compartment
      area="team"
      className="text-shelf-foreground"
      label="Business"
      ref={scope}
    >
      <Words title="Keys for your team">
        <span className="text-shelf-muted">
          And for your own tools, by API and webhooks.
        </span>
      </Words>
      <ul className={styles.keys} ref={rack}>
        {KEYS.map(({ cut, fill, name }) => (
          <li key={name}>
            <svg aria-hidden fill={fill} viewBox="0 0 40 112">
              <path
                d="M20 4a18 18 0 1 1 0 36 18 18 0 0 1 0-36Zm0 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12Z"
                fillRule="evenodd"
              />
              <path d={`M15 36h10v36${cut}v14l-5 5-5-5Z`} />
            </svg>
            <span className="bg-card text-foreground text-label rounded-sm px-2 py-0.5">
              {name}
            </span>
          </li>
        ))}
      </ul>
    </Compartment>
  );
}
