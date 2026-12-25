"use client";

import { useRef } from "react";
import type { Pose } from "@/components/landing/flight";
import { fly, pose } from "@/components/landing/flight";
import { Prop } from "@/components/landing/prop";
import scene from "@/components/landing/scene.module.css";
import screen from "@/components/landing/screen.module.css";
import { ease, useSteps } from "@/components/landing/scroll";
import { Stops } from "@/components/landing/stops";
import { cn } from "@/lib/utils";
import { Library, Platform, Products, Users } from "./homes";
import styles from "./roles.module.css";
import { Shell } from "./shell";
import { WORKSPACES } from "./workspaces";

const ROLES = [
  {
    ground: "bg-tint-peach",
    Home: Library,
    line: "Everything they’ve bought, ready to download again. One account can buy and sell.",
    name: "Buyer",
    open: "/buy/library",
    prop: "basket",
    title: "Library",
    workspace: WORKSPACES.buy,
  },
  {
    ground: "bg-tint-sun",
    Home: Products,
    line: "Products, customers, payouts and analytics for their own store. No one else’s.",
    name: "Seller",
    open: "/sell/products",
    prop: "till",
    title: "Products",
    workspace: WORKSPACES.sell,
  },
  {
    ground: "bg-tint-violet",
    Home: Users,
    line: "Flik’s own team, looking after users, sellers and products. They can’t change a super admin.",
    name: "Staff",
    open: "/staff/users",
    prop: "badge",
    title: "Users",
    workspace: WORKSPACES.staff,
  },
  {
    ground: "bg-tint-sand",
    Home: Platform,
    line: "The whole platform in numbers. Only a super admin can make another one.",
    name: "Super admin",
    open: "/staff/admin",
    prop: "switchboard",
    title: "Platform",
    workspace: WORKSPACES.admin,
  },
] as const;

const LAST = ROLES.length - 1;
const HERE: Pose = { size: 1, turn: 0, x: 0, y: 0 };
const BEFORE: Pose = { size: 0.9, turn: 12, x: -190, y: 0 };

type Parts = React.RefObject<HTMLDivElement | null>;

/** Calls `put` with each part, and where the scroll is for it. */
const each = (
  parts: Parts,
  put: (part: HTMLElement, index: number) => void
) => {
  for (const [index, part] of [...(parts.current?.children ?? [])].entries()) {
    put(part as HTMLElement, index);
  }
};

/** Between role `from` and the next, `u` of the way there. */
const paint =
  (from: number, u: number) => (ground: HTMLElement, index: number) => {
    const over = index === from + 1 ? ease(u, 0.15, 0.6) : 0;
    ground.style.opacity = (index <= from ? 1 : over).toFixed(3);
  };

const say = (from: number, u: number) => (line: HTMLElement, index: number) => {
  const goes = index === from ? 1 - ease(u, 0, 0.14) : 0;
  const comes = index === from + 1 ? ease(u, 0.75, 1) : 0;
  line.style.opacity = Math.max(goes, comes).toFixed(3);
};

/** The object leaves by its own side, and the next one comes in there. */
const swap =
  (from: number, u: number) => (thing: HTMLElement, index: number) => {
    const isHere = index === from ? u < 0.36 : index === from + 1 && u > 0.36;
    thing.style.visibility = isHere ? "visible" : "hidden";
    pose(
      thing,
      index === from
        ? fly(u, [0.04, 0.36], [HERE, BEFORE], 0)
        : fly(u, [0.36, 0.72], [BEFORE, HERE], 0)
    );
  };

/** Each window is dealt onto the last one, from the right. */
const deal =
  (from: number, u: number) => (home: HTMLElement, index: number) => {
    const dealt = index <= from ? 1 : ease(u, 0.1, 0.7);
    const isSeen = index === from || (index === from + 1 && dealt > 0);
    home.style.visibility = isSeen ? "visible" : "hidden";
    home.style.transform = `translate3d(${((1 - dealt) * 115).toFixed(2)}%, 0, 0) rotate(${((1 - dealt) * 5).toFixed(2)}deg)`;
  };

/** Four people open Flik, and each one finds a different place. */
export function Roles() {
  const track = useRef<HTMLElement>(null);
  const grounds = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const things = useRef<HTMLDivElement>(null);
  const homes = useRef<HTMLDivElement>(null);

  useSteps(
    track,
    LAST,
    (at) => {
      const from = Math.min(LAST - 1, Math.floor(at));
      const u = at - from;
      each(grounds, paint(from, u));
      each(words, say(from, u));
      each(things, swap(from, u));
      each(homes, deal(from, u));
    },
    0.45
  );

  return (
    <section
      aria-labelledby="roles-title"
      className={cn(styles.track, "text-tint-foreground")}
      data-screen
      id="roles"
      ref={track}
    >
      <Stops steps={LAST} />
      <div className={cn(screen.screen, styles.stage)}>
        <div aria-hidden className={styles.grounds} ref={grounds}>
          {ROLES.map(({ ground, name }) => (
            <div className={ground} key={name} />
          ))}
        </div>
        <div className={styles.side}>
          <h2 className="text-title-3 lg:text-title-2" id="roles-title">
            Everyone gets their own door
          </h2>
          <div className={styles.words} ref={words}>
            {ROLES.map(({ line, name }) => (
              <div key={name}>
                <h3 className={cn(scene.giant, styles.name, "font-display")}>
                  {name}
                </h3>
                <p className="text-body lg:text-body-lg text-pretty">{line}</p>
              </div>
            ))}
          </div>
        </div>
        <div aria-hidden className={styles.homes} ref={homes}>
          {ROLES.map(({ Home, name, open, title, workspace }) => (
            <div key={name}>
              <Shell
                className="h-full"
                open={open}
                title={title}
                workspace={workspace}
              >
                <div className="p-4 lg:p-6">
                  <Home />
                </div>
              </Shell>
            </div>
          ))}
        </div>
        <div aria-hidden className={styles.things} ref={things}>
          {ROLES.map(({ name, prop }) => (
            <div key={name}>
              <Prop name={prop} sizes="(min-width: 1024px) 340px, 34vw" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
