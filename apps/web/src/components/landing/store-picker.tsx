"use client";

import { useEffect, useRef, useState } from "react";
import { useClaimName } from "@/components/landing/claim-name";
import { StoreOptions } from "@/components/landing/store-options";
import type { StoreChoice } from "@/components/landing/store-themes";
import {
  FIRST_CHOICE,
  STORE_LOOKS,
  themeFor,
} from "@/components/landing/store-themes";
import { StoreWindow } from "@/components/landing/store-window";
import { STORE_FONT_CLASSES } from "@/components/storefront/store-fonts";
import { slugify } from "@/lib/slugify";
import {
  resolveStoreTheme,
  STORE_CORNER_RADII,
  STORE_CORNERS,
  STORE_FONT_INFO,
  STORE_FONT_PAIRINGS,
} from "@/lib/store-theme/theme";
import { cn } from "@/lib/utils";

/** True once the element is about a screen away. */
function useNear() {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node) {
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setNear(true);
          observer.disconnect();
        }
      },
      { rootMargin: "100% 0px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return [ref, near] as const;
}

const named = (slug: string) =>
  slug
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

export function StorePicker() {
  const [choice, setChoice] = useState<StoreChoice>(FIRST_CHOICE);
  // The type tiles wear their own fonts, which are only fetched near here.
  const [ref, near] = useNear();
  const slug = slugify(useClaimName()) || "ada";
  const set = (part: Partial<StoreChoice>) =>
    setChoice((current) => ({ ...current, ...part }));

  return (
    <>
      <div className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center">
        <StoreWindow owner={named(slug)} slug={slug} theme={themeFor(choice)} />
        <p className="text-caption text-muted-foreground mt-1 text-center lg:mt-2">
          A sample store.
        </p>
      </div>
      <div
        className="flex flex-col gap-2 lg:col-start-1 lg:row-start-2 lg:gap-4 lg:self-start"
        ref={ref}
      >
        <StoreOptions
          className="grid-cols-4 lg:grid-cols-2"
          legend="Theme"
          name="store-look"
          onChange={(look) => set({ look })}
          options={STORE_LOOKS.map((look) => {
            const { vars } = resolveStoreTheme(look);
            return {
              content: (
                <>
                  <span
                    aria-hidden
                    className="ring-border-strong size-5 shrink-0 rounded-full ring-1"
                    style={{
                      background: `linear-gradient(120deg, ${vars["--store-bg"]} 50%, ${vars["--store-accent"]} 50%)`,
                    }}
                  />
                  <span>{look.name}</span>
                </>
              ),
              value: look.name,
            };
          })}
          value={choice.look}
        />
        <StoreOptions
          className="grid-cols-3 lg:grid-cols-2 lg:*:last:col-span-2"
          legend="Headline type"
          name="store-type"
          onChange={(fonts) => set({ fonts })}
          options={STORE_FONT_PAIRINGS.map((pairing) => ({
            content: (
              <span
                className={cn(STORE_FONT_CLASSES[pairing])}
                style={
                  near
                    ? { fontFamily: STORE_FONT_INFO[pairing].displayFamily }
                    : undefined
                }
              >
                {STORE_FONT_INFO[pairing].label}
              </span>
            ),
            value: pairing,
          }))}
          value={choice.fonts}
        />
        <StoreOptions
          className="grid-cols-3"
          legend="Corners"
          name="store-corners"
          onChange={(corners) => set({ corners })}
          options={STORE_CORNERS.map((corners) => ({
            content: <span>{STORE_CORNER_RADII[corners].label}</span>,
            value: corners,
          }))}
          value={choice.corners}
        />
      </div>
    </>
  );
}
