"use client";

import type { ReactNode } from "react";
import { useEffect, useLayoutEffect, useState } from "react";
import { ThemeSwitch } from "@/components/ui/theme-switch";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { COMPONENT_CATALOG } from "@/lib/design-catalog";
import {
  DESIGN_THEME_BOOTSTRAP_ATTR,
  DESIGN_THEME_KEY,
} from "@/lib/design-theme";
import { cn } from "@/lib/utils";
import { BrandSection } from "./brand-section";
import { ChartSamples } from "./chart-samples";
import { ComponentCatalog } from "./components-section";
import { IconTokens } from "./icons-section";
import { PacingSection } from "./pacing-section";
import { StorePlayground } from "./store-playground";
import {
  ColourTokens,
  MotionTokens,
  ShapeTokens,
  TypeTokens,
} from "./tokens-section";

// Living reference for the Flik design system, rendered from the real
// tokens and components. Rules for agents: .claude/skills/flik-design.

const SECTIONS = [
  { id: "logo", label: "Logo" },
  { id: "colour", label: "Colour" },
  { id: "type", label: "Type" },
  { id: "shape", label: "Space and shape" },
  { id: "motion", label: "Motion" },
  { id: "pacing", label: "Pacing" },
  { id: "components", label: "Components" },
  { id: "icons", label: "Icons" },
  { id: "charts", label: "Charts" },
  { id: "store", label: "Store theme" },
] as const;

type SectionId = (typeof SECTIONS)[number]["id"];

function Section({
  children,
  id,
  intro,
  title,
}: {
  children: ReactNode;
  id: SectionId;
  intro?: string;
  title: string;
}) {
  return (
    <section
      aria-labelledby={`${id}-title`}
      className="flex scroll-mt-8 flex-col gap-6"
      id={id}
    >
      <div className="flex flex-col gap-2">
        <h2 className="text-title-1 text-balance" id={`${id}-title`}>
          {title}
        </h2>
        {intro ? (
          <p className="text-body-sm text-muted-foreground max-w-2xl text-pretty">
            {intro}
          </p>
        ) : null}
      </div>
      {children}
    </section>
  );
}

/** Marks the section nearest the top of the screen in the index. */
function useActiveSection(): SectionId {
  const [active, setActive] = useState<SectionId>("logo");
  useEffect(() => {
    const nodes = SECTIONS.map((section) =>
      document.querySelector<HTMLElement>(`#${section.id}`)
    ).filter((node): node is HTMLElement => node !== null);
    // Each callback only lists sections that changed, so keep the whole set
    // of sections in the band and pick the highest one still in it.
    const inBand = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            inBand.add(entry.target.id);
          } else {
            inBand.delete(entry.target.id);
          }
        }
        const first = SECTIONS.find((section) => inBand.has(section.id));
        if (first) {
          setActive(first.id);
        }
      },
      { rootMargin: "0px 0px -70% 0px" }
    );
    for (const node of nodes) {
      observer.observe(node);
    }
    return () => observer.disconnect();
  }, []);
  return active;
}

export default function DesignSystemPage() {
  const { resolved, scheme, setScheme } = useColorScheme(DESIGN_THEME_KEY);
  const dark = resolved === "dark";
  const active = useActiveSection();

  // Dark mode goes on the root element, so dialogs, menus and other popups
  // that render in portals follow the switch too.
  // Before paint, and it takes over from the script in the root layout.
  useLayoutEffect(() => {
    const root = document.documentElement;
    const bootstrapped = root.hasAttribute(DESIGN_THEME_BOOTSTRAP_ATTR);
    root.removeAttribute(DESIGN_THEME_BOOTSTRAP_ATTR);
    const had = root.classList.contains("dark") && !bootstrapped;
    root.classList.toggle("dark", dark || had);
    return () => {
      root.classList.toggle("dark", had);
    };
  }, [dark]);

  return (
    <div className="bg-background text-foreground min-h-dvh">
      <a
        className="bg-background text-foreground focus-visible:ring-ring sr-only rounded-md px-3 py-2 focus:not-sr-only focus:fixed focus:inset-s-4 focus:top-4 focus:z-50 focus-visible:ring-2"
        href="#design-main"
      >
        Skip to content
      </a>
      <div className="mx-auto flex max-w-7xl gap-12 px-6 py-12">
        <nav
          aria-label="On this page"
          className="sticky top-12 hidden h-fit w-44 shrink-0 flex-col gap-3 lg:flex"
        >
          <span className="text-overline text-muted-foreground font-mono uppercase">
            On this page
          </span>
          <div className="flex flex-col gap-1">
            {SECTIONS.map((section) => (
              <a
                aria-current={active === section.id ? "true" : undefined}
                className={cn(
                  "text-body-sm hover:bg-accent rounded-md px-3 py-1.5",
                  active === section.id
                    ? "bg-accent text-foreground font-medium"
                    : "text-muted-foreground"
                )}
                href={`#${section.id}`}
                key={section.id}
              >
                {section.label}
              </a>
            ))}
          </div>
        </nav>

        <main
          className="flex min-w-0 flex-1 flex-col gap-20 outline-none"
          id="design-main"
          tabIndex={-1}
        >
          <header className="flex flex-wrap items-end justify-between gap-6">
            <div className="flex flex-col gap-2">
              <h1 className="font-display text-display-lg text-balance">
                Flik design system
              </h1>
              <p className="text-body text-muted-foreground max-w-xl text-pretty">
                The logo, tokens, {COMPONENT_CATALOG.length} components, icons,
                charts and store themes, rendered from the code the app ships.
              </p>
            </div>
            <ThemeSwitch onChange={setScheme} value={scheme} />
          </header>

          <Section
            id="logo"
            intro="Two cards, the front one flicked forward, like a sale leaving the shelf."
            title="Logo"
          >
            <BrandSection />
          </Section>

          <Section id="colour" title="Colour">
            <ColourTokens />
          </Section>

          <Section
            id="type"
            intro="Bricolage Grotesque for storefront and marketing headlines, Geist for the rest, Geist Mono for data about data."
            title="Type"
          >
            <TypeTokens />
          </Section>

          <Section id="shape" title="Space and shape">
            <ShapeTokens />
          </Section>

          <Section id="motion" title="Motion">
            <MotionTokens />
          </Section>

          <Section
            id="pacing"
            intro="How marketing pages move: one push of the scroll, one moment. Press fast and see that nothing is skipped."
            title="Pacing"
          >
            <PacingSection />
          </Section>

          <Section
            id="components"
            intro="Driven by src/lib/design-catalog.ts, the same list the flik-design skill uses."
            title="Components"
          >
            <ComponentCatalog />
          </Section>

          <Section
            id="icons"
            intro="Phosphor only, in currentColor. An icon never carries meaning alone."
            title="Icons"
          >
            <IconTokens />
          </Section>

          <Section
            id="charts"
            intro="Flik’s own chart kit in src/components/charts."
            title="Charts"
          >
            <ChartSamples />
          </Section>

          <Section id="store" title="Store theme">
            <StorePlayground />
          </Section>
        </main>
      </div>
    </div>
  );
}
