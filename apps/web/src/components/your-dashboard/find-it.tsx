"use client";

import { MagnifyingGlassIcon as Search } from "@phosphor-icons/react/ssr";
import { Command } from "cmdk";
import { useInView } from "motion/react";
import { useRef, useState } from "react";
import scene from "@/components/landing/scene.module.css";
import screen from "@/components/landing/screen.module.css";
import { PaletteGroup, PaletteItem } from "@/components/shared/palette-items";
import { SETTINGS_NAV } from "@/components/shared/workspace-nav";
import { cn } from "@/lib/utils";
import styles from "./find-it.module.css";
import { WORKSPACES } from "./workspaces";

const GROUPS = [...WORKSPACES.sell.nav, ...SETTINGS_NAV];

/** The dashboard's own search, on real pages. */
export function FindIt() {
  const [went, setWent] = useState("");
  // cmdk scrolls to its picked page as it mounts, and takes the window along.
  // So the pages join a moment later, with the first one already picked.
  const list = useRef<HTMLDivElement>(null);
  const isNear = useInView(list, { margin: "100% 0px", once: true });
  return (
    <section
      aria-labelledby="find-title"
      className={cn(
        screen.screen,
        styles.find,
        "bg-tint-pink text-tint-foreground"
      )}
      data-screen
      id="find"
    >
      <div className={styles.words}>
        <h2
          className={cn(scene.giant, styles.title, "font-display")}
          id="find-title"
        >
          Press ⌘K, <span>be there</span>
        </h2>
        <p className="text-body-lg text-pretty" role="status">
          {went
            ? `In your dashboard, that opens ${went}.`
            : "Type the start of a page, then press Enter or tap it. Search sits at the top of every dashboard page."}
        </p>
      </div>
      <Command
        className={cn(styles.palette, "bg-popover text-popover-foreground")}
        defaultValue={`${GROUPS[0].label} ${GROUPS[0].items[0].label}`}
        label="Go to a page"
      >
        <div className="border-border has-focus-visible:ring-ring flex items-center gap-3 rounded-t-[inherit] border-b px-5 has-focus-visible:ring-2 has-focus-visible:ring-inset">
          <Search aria-hidden className="text-muted-foreground size-5" />
          <Command.Input
            className="placeholder:text-muted-foreground text-body-lg h-16 w-full bg-transparent outline-none"
            placeholder="Go to a page…"
          />
        </div>
        <Command.List className={styles.list} ref={list}>
          {isNear ? (
            <Command.Empty className="text-muted-foreground text-body-sm py-6 text-center">
              No page matches that.
            </Command.Empty>
          ) : null}
          {(isNear ? GROUPS : []).map(({ items, label: heading }) => (
            <PaletteGroup heading={heading} key={heading}>
              {items.map(({ href, icon, label }) => (
                <PaletteItem
                  icon={icon}
                  key={href}
                  label={label}
                  onSelect={() => setWent(label)}
                  value={`${heading} ${label}`}
                />
              ))}
            </PaletteGroup>
          ))}
        </Command.List>
      </Command>
    </section>
  );
}
