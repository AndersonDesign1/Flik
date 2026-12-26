"use client";

import { useRef } from "react";
import { Prop } from "@/components/landing/prop";
import type { PropName } from "@/components/landing/prop-sizes";
import { useDrift } from "@/components/landing/scroll";
import { cn } from "@/lib/utils";
import styles from "./everything.module.css";
import screen from "./screen.module.css";

/** What needs no scene of its own, set large, with its object in the line. */
const ALSO: { name: string; prop?: PropName }[] = [
  { name: "Unlimited products" },
  { name: "Once or monthly" },
  { name: "Refunds on your terms" },
  { name: "Bundles", prop: "gift" },
  { name: "Affiliate links", prop: "megaphone" },
  { name: "Customer emails", prop: "letter" },
  { name: "Team members", prop: "keyring" },
  { name: "API and webhooks", prop: "plug" },
  { name: "Audit log", prop: "magnifier" },
];

/** The scroll tips each object a little one way, then the other. */
export function AlsoInTheBox() {
  const list = useRef<HTMLUListElement>(null);

  useDrift(list, (at) => {
    const props = list.current?.querySelectorAll("img") ?? [];
    for (const [index, prop] of [...props].entries()) {
      const lean = (at - 0.5) * (index % 2 ? -14 : 14);
      prop.style.transform = `rotate(${lean.toFixed(2)}deg)`;
    }
  });

  return (
    <ul
      className={cn(screen.screen, styles.also, "font-display")}
      data-screen
      ref={list}
    >
      {ALSO.map(({ name, prop }) => (
        <li key={name}>
          <span className={styles.name}>{name}</span>
          {prop ? <Prop name={prop} sizes="200px" /> : null}
        </li>
      ))}
    </ul>
  );
}
