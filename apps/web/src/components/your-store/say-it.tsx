"use client";

import { useRef } from "react";
import { STORE_ADDRESS } from "@/components/landing/goods";
import scene from "@/components/landing/scene.module.css";
import screen from "@/components/landing/screen.module.css";
import { ease, useSteps } from "@/components/landing/scroll";
import { Stops } from "@/components/landing/stops";
import type { StoreLayoutProduct } from "@/components/storefront/store-layout";
import { StoreLayout } from "@/components/storefront/store-layout";
import { StoreThemeProvider } from "@/components/storefront/store-theme-provider";
import { Badge } from "@/components/ui/badge";
import type { StoreTheme } from "@/lib/store-theme/theme";
import { cn } from "@/lib/utils";
import styles from "./say-it.module.css";

const sells = (
  id: string,
  name: string,
  kind: string,
  price: string,
  src = `/landing/props/${id}.webp`
): StoreLayoutProduct => ({ id, image: { alt: "", src }, kind, name, price });

/** What someone might ask for, and the store that answers it. */
const ASKED: {
  action: string;
  line: string;
  name: string;
  products: StoreLayoutProduct[];
  slug: string;
  theme: StoreTheme;
  words: string;
}[] = [
  {
    action: "Get every kit, $60",
    line: "Drum kits and loops, made at night.",
    name: "Low end",
    products: [
      sells("cass", "Night bus", "Drum kit", "$18", "/landing/cass.webp"),
      sells("drum", "Pad kit", "Drum kit", "$22"),
      sells("vinyl", "Dust and crackle", "Loops", "$12"),
      sells("headphones", "Close to the ear", "Loops", "$14"),
      sells("shades", "Late set", "Presets", "$9"),
    ],
    slug: "low-end",
    theme: {
      accent: "#f48fc0",
      base: "dark",
      buttons: "filled",
      corners: "sharp",
      fonts: "technical",
      layout: "magazine",
    },
    words: "Like a record shop at night. One big cover, loud.",
  },
  {
    action: "License them all, $70",
    line: "Letters cut by hand, sold by the file.",
    name: "Oda Type",
    products: [
      sells("font", "Oda Grotesk", "Family", "$24", "/landing/font.webp"),
      sells("glyph", "Oda Text", "Family", "$24"),
      sells("amp", "Ampersands", "Symbols", "$9"),
      sells("pencil", "Oda Script", "Single", "$16"),
      sells("zines", "Specimen book", "PDF", "$6"),
    ],
    slug: "oda-type",
    theme: {
      accent: "#1d4ed8",
      base: "warm",
      buttons: "outline",
      corners: "sharp",
      fonts: "classic",
      layout: "index",
    },
    words: "Quiet. Just my typefaces, in one list.",
  },
  {
    action: "Get the lot, $29",
    line: "Printables for slow afternoons.",
    name: "Craft club",
    products: [
      sells("yarn", "First scarf", "Pattern", "$9"),
      sells("stickers", "Sticker sheet", "Printable", "$5"),
      sells("candle", "Candle labels", "Printable", "$6"),
      sells("gift", "Gift wrap", "Printable", "$4"),
      sells("puzzle", "Jigsaw maker", "Template", "$12"),
    ],
    slug: "craft-club",
    theme: {
      accent: "#ffc93c",
      base: "light",
      buttons: "filled",
      corners: "round",
      fonts: "friendly",
      layout: "tabletop",
    },
    words: "Make it feel like my kitchen table. Warm and messy.",
  },
];

const LAST = ASKED.length - 1;

/** What's planned: say what you want, and the store is laid out for you. */
export function SayIt() {
  const track = useRef<HTMLElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const pile = useRef<HTMLDivElement>(null);

  useSteps(
    track,
    LAST,
    (at) => {
      for (const [index, line] of [
        ...(words.current?.children ?? []),
      ].entries()) {
        const u = at - index;
        // Asked first, and gone before the next one is.
        const shown = u < 0 ? ease(u + 1, 0.16, 0.34) : 1 - ease(u, 0, 0.14);
        const element = line as HTMLElement;
        element.style.opacity = (index === 0 && u < 0 ? 1 : shown).toFixed(3);
      }
      for (const [index, store] of [
        ...(pile.current?.children ?? []),
      ].entries()) {
        const up = index === 0 ? 1 : ease(at - index + 1, 0.4, 0.95);
        const under = ease(at - index, 0.4, 0.95);
        const element = store as HTMLElement;
        element.style.transform = `translate3d(0, ${((1 - up) * 110).toFixed(2)}%, 0) scale(${(1 - under * 0.05).toFixed(4)})`;
        element.style.visibility = up > 0 && under < 1 ? "visible" : "hidden";
      }
    },
    0.45
  );

  return (
    <section
      aria-labelledby="say-title"
      className={cn(styles.track, "text-tint-foreground")}
      data-screen
      id="say-it"
      ref={track}
    >
      <Stops steps={LAST} />
      <div className={cn(screen.screen, styles.stage, "bg-tint-violet")}>
        <div className={styles.words}>
          <div className="flex flex-col items-start gap-3">
            <Badge variant="secondary">Planned</Badge>
            <h2
              className="text-title-2 lg:text-title-1 text-pretty"
              id="say-title"
            >
              Say it, and Flik’s AI lays it out
            </h2>
          </div>
          <div className={styles.asked} ref={words}>
            {ASKED.map((asked) => (
              <p
                className={cn(
                  scene.giant,
                  styles.quote,
                  "font-display text-balance"
                )}
                key={asked.slug}
              >
                “{asked.words}”
              </p>
            ))}
          </div>
          <p className="text-body lg:text-body-lg max-w-md text-pretty">
            We plan to build a helper into every store. You describe it, it
            picks the layout, and you change anything you like after.
          </p>
        </div>
        <div aria-hidden className={styles.pile} ref={pile}>
          {ASKED.map(({ action, line, name, products, slug, theme }) => (
            <StoreThemeProvider
              className={cn(
                styles.window,
                "bg-store-bg text-store-fg shadow-2xl"
              )}
              key={slug}
              scope={`say-${slug}`}
              theme={theme}
            >
              <p className="border-store-border text-code flex h-10 items-center justify-center border-b px-4 font-mono">
                <span className="truncate">
                  {STORE_ADDRESS}
                  {slug}
                </span>
              </p>
              <div className={styles.page}>
                <StoreLayout
                  action={action}
                  layout={theme.layout}
                  line={line}
                  name={name}
                  products={products}
                />
              </div>
            </StoreThemeProvider>
          ))}
        </div>
      </div>
    </section>
  );
}
