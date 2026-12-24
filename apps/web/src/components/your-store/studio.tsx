"use client";

import { ShuffleIcon as Shuffle } from "@phosphor-icons/react/ssr";
import { motion, useReducedMotion } from "motion/react";
import { useId, useState } from "react";
import { setClaimName, useClaimName } from "@/components/landing/claim-name";
import { STORE_ADDRESS } from "@/components/landing/goods";
import { Prop } from "@/components/landing/prop";
import screen from "@/components/landing/screen.module.css";
import {
  SAMPLE_ACTION,
  SAMPLE_LINE,
  SAMPLE_PRODUCTS,
} from "@/components/landing/store-front";
import { StoreLayout } from "@/components/storefront/store-layout";
import { StoreThemeProvider } from "@/components/storefront/store-theme-provider";
import { AnimatedIcon } from "@/components/ui/animated-icon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SegmentedControl } from "@/components/ui/segmented-control";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DURATION, EASING } from "@/lib/design-system";
import { slugify } from "@/lib/slugify";
import type {
  StoreBase,
  StoreCorners,
  StoreFontPairing,
  StoreTheme,
} from "@/lib/store-theme/theme";
import {
  STORE_BASE_PALETTES,
  STORE_BASES,
  STORE_CORNER_RADII,
  STORE_CORNERS,
  STORE_FONT_INFO,
  STORE_FONT_PAIRINGS,
  STORE_LAYOUT_INFO,
  STORE_LAYOUTS,
} from "@/lib/store-theme/theme";
import { cn } from "@/lib/utils";
import { LayoutIcon } from "./layout-icon";
import styles from "./studio.module.css";

const COLOURS = [
  { hex: "#6d28d9", name: "Violet" },
  { hex: "#e4572e", name: "Tomato" },
  { hex: "#ffc93c", name: "Sun" },
  { hex: "#1f6b45", name: "Garden" },
  { hex: "#1d4ed8", name: "Ink blue" },
  { hex: "#f48fc0", name: "Pink" },
  { hex: "#191918", name: "Black" },
] as const;

const FIRST: StoreTheme = {
  accent: "#e4572e",
  base: "warm",
  buttons: "filled",
  corners: "round",
  fonts: "classic",
  layout: "tabletop",
};

/** Any of them but the one that's on, so a press always changes something. */
function other<T>(options: readonly T[], now: T): T {
  const rest = options.filter((option) => option !== now);
  return rest[Math.floor(Math.random() * rest.length)] ?? now;
}

const shuffled = (theme: StoreTheme): StoreTheme => ({
  accent: other(
    COLOURS.map(({ hex }) => hex as string),
    theme.accent
  ),
  base: other(STORE_BASES, theme.base),
  buttons: "filled",
  corners: other(STORE_CORNERS, theme.corners),
  fonts: other(STORE_FONT_PAIRINGS, theme.fonts),
  layout: other(STORE_LAYOUTS, theme.layout),
});

/** Every setting a store has, working on a sample store beside them. */
export function Studio() {
  const ids = useId();
  const reduce = useReducedMotion();
  const [theme, setTheme] = useState(FIRST);
  const name = useClaimName();
  const slug = slugify(name) || "ada";

  const set = <K extends keyof StoreTheme>(key: K, value: StoreTheme[K]) =>
    setTheme((now) => ({ ...now, [key]: value }));

  return (
    <section
      aria-labelledby={`${ids}-title`}
      className={cn(screen.screen, styles.studio, "bg-muted")}
      data-screen
      id="try"
    >
      <div className={styles.panel}>
        <div className={styles.head}>
          <h2
            className="font-display text-display-lg xl:text-display-xl"
            id={`${ids}-title`}
          >
            Your turn
          </h2>
          <Prop name="roller" sizes="140px" />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor={`${ids}-name`}>Store name</Label>
          <Input
            autoComplete="off"
            id={`${ids}-name`}
            maxLength={24}
            onChange={(event) => setClaimName(event.target.value)}
            placeholder="Ada’s shelf"
            spellCheck={false}
            value={name}
          />
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className="text-label mb-2">Layout</legend>
          <div className="grid grid-cols-4 gap-1">
            {STORE_LAYOUTS.map((layout) => (
              <Button
                aria-pressed={theme.layout === layout}
                className="h-20 flex-col gap-2"
                key={layout}
                onClick={() => set("layout", layout)}
                size="sm"
                variant={theme.layout === layout ? "quiet" : "ghost"}
              >
                <LayoutIcon layout={layout} />
                {STORE_LAYOUT_INFO[layout].label}
              </Button>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="text-label mb-1">Colour</legend>
          <div className="-mx-1 flex">
            {COLOURS.map(({ hex, name: colour }) => (
              <Button
                aria-label={colour}
                aria-pressed={theme.accent === hex}
                className="size-11"
                key={hex}
                onClick={() => set("accent", hex)}
                size="icon"
                variant={theme.accent === hex ? "quiet" : "ghost"}
              >
                <span
                  className="border-foreground/20 size-6 rounded-full border"
                  style={{ background: hex }}
                />
              </Button>
            ))}
          </div>
        </fieldset>

        <div className="flex flex-wrap gap-x-6 gap-y-4">
          <div className="flex flex-col items-start gap-2">
            <span aria-hidden className="text-label">
              Background
            </span>
            <SegmentedControl<StoreBase>
              label="Background"
              onChange={(base) => set("base", base)}
              options={STORE_BASES.map((value) => ({
                label: STORE_BASE_PALETTES[value].label,
                value,
              }))}
              value={theme.base}
            />
          </div>
          <div className="flex flex-col items-start gap-2">
            <span aria-hidden className="text-label">
              Corners
            </span>
            <SegmentedControl<StoreCorners>
              label="Corners"
              onChange={(corners) => set("corners", corners)}
              options={STORE_CORNERS.map((value) => ({
                label: STORE_CORNER_RADII[value].label,
                value,
              }))}
              value={theme.corners}
            />
          </div>
        </div>

        <div className="flex items-end gap-3">
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <Label htmlFor={`${ids}-type`}>Type</Label>
            <Select
              onValueChange={(value) => set("fonts", value as StoreFontPairing)}
              value={theme.fonts}
            >
              <SelectTrigger className="w-full" id={`${ids}-type`}>
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent>
                {STORE_FONT_PAIRINGS.map((pairing) => (
                  <SelectItem key={pairing} value={pairing}>
                    {STORE_FONT_INFO[pairing].label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button onClick={() => setTheme(shuffled)}>
            <AnimatedIcon icon={Shuffle} movement="flip" />
            Surprise me
          </Button>
        </div>
      </div>

      <div className={styles.stage}>
        <StoreThemeProvider
          className={cn(
            styles.window,
            "bg-store-bg text-store-fg shadow-2xl transition-colors duration-300"
          )}
          scope="your-store"
          theme={theme}
        >
          <p className="border-store-border text-code flex h-10 items-center justify-center border-b px-4 font-mono">
            <span className="truncate">
              {STORE_ADDRESS}
              {slug}
            </span>
          </p>
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className={styles.page}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24 }}
            key={theme.layout}
            transition={{ duration: DURATION.slow, ease: EASING.outQuart }}
          >
            <StoreLayout
              action={SAMPLE_ACTION}
              layout={theme.layout}
              line={SAMPLE_LINE}
              name={name.trim() || "Ada’s shelf"}
              products={SAMPLE_PRODUCTS}
            />
          </motion.div>
        </StoreThemeProvider>
      </div>
      <span aria-hidden className={screen.foot} data-foot />
    </section>
  );
}
