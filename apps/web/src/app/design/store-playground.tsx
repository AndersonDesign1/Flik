"use client";

import {
  ImageIcon as ImageSquare,
  ShoppingBagIcon as ShoppingBag,
} from "@phosphor-icons/react/ssr";
import { useId, useMemo, useState } from "react";
import {
  SAMPLE_ACTION,
  SAMPLE_LINE,
  SAMPLE_PRODUCTS,
} from "@/components/landing/store-front";
import { StoreLayout } from "@/components/storefront/store-layout";
import { StoreThemeProvider } from "@/components/storefront/store-theme-provider";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatRatio, normalizeHex } from "@/lib/store-theme/color";
import type {
  StoreBase,
  StoreButtonStyle,
  StoreCorners,
  StoreFontPairing,
  StoreLayoutName,
  StoreTheme,
} from "@/lib/store-theme/theme";
import {
  DEFAULT_STORE_THEME,
  describeAdjustments,
  resolveStoreTheme,
  STORE_BASE_PALETTES,
  STORE_BASES,
  STORE_BUTTON_STYLES,
  STORE_CORNER_RADII,
  STORE_CORNERS,
  STORE_FONT_INFO,
  STORE_FONT_PAIRINGS,
  STORE_LAYOUT_INFO,
  STORE_LAYOUTS,
  storeThemeCss,
} from "@/lib/store-theme/theme";

const PRESETS = [
  { hex: "#6d28d9", name: "Flik violet" },
  { hex: "#e4572e", name: "Tomato" },
  { hex: "#ffd400", name: "Sun" },
  { hex: "#0e8a7d", name: "Teal" },
  { hex: "#87ceeb", name: "Sky" },
  { hex: "#d6336c", name: "Rose" },
  { hex: "#2f6b3a", name: "Forest" },
  { hex: "#191918", name: "Ink" },
] as const;

const BUTTON_LABELS: Record<StoreButtonStyle, string> = {
  filled: "Filled",
  outline: "Outline",
};

function Segmented<T extends string>({
  label,
  onChange,
  options,
  value,
}: {
  label: string;
  onChange: (value: T) => void;
  options: readonly { label: string; value: T }[];
  value: T;
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="text-label">{label}</legend>
      <div className="bg-muted inline-flex w-fit gap-1 rounded-lg p-1">
        {options.map((option) => (
          <Button
            aria-pressed={option.value === value}
            key={option.value}
            onClick={() => onChange(option.value)}
            size="sm"
            variant={option.value === value ? "outline" : "ghost"}
          >
            {option.label}
          </Button>
        ))}
      </div>
    </fieldset>
  );
}

function MockStore() {
  return (
    <div className="flex flex-col">
      <header className="border-store-border flex items-center justify-between gap-4 border-b px-6 py-4">
        <span className="font-store-display text-title-2 text-balance">
          Ada’s presets
        </span>
        <nav aria-label="Store" className="flex items-center gap-5">
          <a
            className="text-body-sm text-store-muted hover:text-store-fg hidden sm:inline"
            href="#store"
          >
            Shop
          </a>
          <a
            className="text-body-sm text-store-muted hover:text-store-fg hidden sm:inline"
            href="#store"
          >
            About
          </a>
          <Button size="sm" variant="store-quiet">
            <ShoppingBag />
            Cart
          </Button>
        </nav>
      </header>

      <div className="grid gap-6 p-6 md:grid-cols-2">
        <article className="border-store-border bg-store-surface rounded-store-card flex flex-col gap-4 overflow-hidden border">
          <div className="bg-store-accent-soft text-store-accent-soft-foreground flex aspect-4/3 items-center justify-center">
            <ImageSquare
              aria-hidden="true"
              className="size-8"
              weight="duotone"
            />
          </div>
          <div className="flex flex-col gap-2 px-5 pb-5">
            <div className="flex items-center justify-between gap-3">
              <h4 className="font-store-display text-title-3 text-balance">
                Golden hour presets
              </h4>
              <Badge variant="store">New</Badge>
            </div>
            <p className="text-body-sm text-store-muted text-pretty">
              12 photo presets for warm skin tones.
            </p>
            <p className="text-label text-store-link tabular-nums">
              {"$"}19.00
            </p>
          </div>
        </article>

        <div className="border-store-border rounded-store-card flex flex-col gap-4 border p-5">
          <span className="text-caption text-store-muted">Product page</span>
          <h4 className="font-store-display text-display-md text-balance">
            Golden hour presets
          </h4>
          <p className="font-store-display text-metric tabular-nums">
            {"$"}19.00
          </p>
          <p className="text-body-sm text-store-muted text-pretty">
            Instant download. Works on desktop and phone.
          </p>
          <div className="flex flex-col gap-2">
            <Button className="w-full" size="lg" variant="store">
              Buy for {"$"}19.00
            </Button>
            <Button className="w-full" variant="store-quiet">
              Add to cart
            </Button>
          </div>
          <a
            className="text-body-sm text-store-link w-fit underline underline-offset-4"
            href="#store"
          >
            Refund policy
          </a>
        </div>
      </div>
    </div>
  );
}

export function StorePlayground() {
  const ids = useId();
  const [theme, setTheme] = useState<StoreTheme>(DEFAULT_STORE_THEME);
  const [hexDraft, setHexDraft] = useState(DEFAULT_STORE_THEME.accent);

  const resolved = useMemo(() => resolveStoreTheme(theme), [theme]);
  const note = describeAdjustments(resolved.adjustments);
  const css = useMemo(() => storeThemeCss(theme, "ada-presets"), [theme]);

  const set = <K extends keyof StoreTheme>(key: K, value: StoreTheme[K]) =>
    setTheme((current) => ({ ...current, [key]: value }));

  const pickAccent = (hex: string) => {
    setHexDraft(hex);
    set("accent", hex);
  };

  const onHexChange = (value: string) => {
    setHexDraft(value);
    const hex = normalizeHex(value);
    if (hex) {
      set("accent", hex);
    }
  };

  const fontInfo = STORE_FONT_INFO[theme.fonts];

  return (
    <div className="flex flex-col gap-8">
      <p className="text-body-sm text-muted-foreground max-w-2xl text-pretty">
        Creators will restyle their own store with these six choices. The layout
        moves everything around, and Flik’s app around it never changes.
      </p>

      <div className="flex flex-col gap-8 lg:flex-row">
        <div className="flex flex-col gap-6 lg:w-80 lg:shrink-0">
          <div className="flex flex-col gap-2">
            <Segmented
              label="Layout"
              onChange={(value: StoreLayoutName) => set("layout", value)}
              options={STORE_LAYOUTS.map((value) => ({
                value,
                label: STORE_LAYOUT_INFO[value].label,
              }))}
              value={theme.layout}
            />
            <p className="text-caption text-muted-foreground text-pretty">
              {STORE_LAYOUT_INFO[theme.layout].suits}
            </p>
          </div>

          <fieldset className="flex flex-col gap-3">
            <legend className="text-label">Accent</legend>
            <div className="grid w-fit grid-cols-8 gap-1">
              {PRESETS.map((preset) => (
                <Button
                  aria-label={preset.name}
                  aria-pressed={theme.accent === preset.hex}
                  key={preset.hex}
                  onClick={() => pickAccent(preset.hex)}
                  size="icon"
                  variant={theme.accent === preset.hex ? "outline" : "ghost"}
                >
                  <span
                    className="border-foreground/25 size-5 rounded-full border"
                    style={{ background: preset.hex }}
                  />
                </Button>
              ))}
            </div>
            <div className="flex items-end gap-3">
              <div className="flex flex-col gap-2">
                <Label htmlFor={`${ids}-picker`}>Any colour</Label>
                <Input
                  className="w-16"
                  id={`${ids}-picker`}
                  onChange={(event) => pickAccent(event.target.value)}
                  type="color"
                  value={theme.accent}
                />
              </div>
              <div className="flex flex-1 flex-col gap-2">
                <Label htmlFor={`${ids}-hex`}>Hex</Label>
                <Input
                  aria-describedby={`${ids}-note`}
                  autoComplete="off"
                  id={`${ids}-hex`}
                  onChange={(event) => onHexChange(event.target.value)}
                  spellCheck={false}
                  value={hexDraft}
                />
              </div>
            </div>
          </fieldset>

          <Segmented
            label="Base"
            onChange={(value: StoreBase) => set("base", value)}
            options={STORE_BASES.map((value) => ({
              value,
              label: STORE_BASE_PALETTES[value].label,
            }))}
            value={theme.base}
          />

          <div className="flex flex-col gap-2">
            <Label htmlFor={`${ids}-fonts`}>Fonts</Label>
            <Select
              onValueChange={(value) => set("fonts", value as StoreFontPairing)}
              value={theme.fonts}
            >
              <SelectTrigger id={`${ids}-fonts`}>
                <SelectValue placeholder="Fonts" />
              </SelectTrigger>
              <SelectContent>
                {STORE_FONT_PAIRINGS.map((pairing) => (
                  <SelectItem key={pairing} value={pairing}>
                    {STORE_FONT_INFO[pairing].label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-caption text-muted-foreground text-pretty">
              {fontInfo.display} and {fontInfo.body}. {fontInfo.suits}
            </p>
          </div>

          <Segmented
            label="Corners"
            onChange={(value: StoreCorners) => set("corners", value)}
            options={STORE_CORNERS.map((value) => ({
              value,
              label: STORE_CORNER_RADII[value].label,
            }))}
            value={theme.corners}
          />

          <Segmented
            label="Buttons"
            onChange={(value: StoreButtonStyle) => set("buttons", value)}
            options={STORE_BUTTON_STYLES.map((value) => ({
              value,
              label: BUTTON_LABELS[value],
            }))}
            value={theme.buttons}
          />

          <div
            aria-live="polite"
            className="flex flex-col gap-2"
            id={`${ids}-note`}
            role="status"
          >
            {note ? (
              <>
                <p className="text-body-sm text-pretty">{note}</p>
                <ul className="flex flex-col gap-2">
                  {resolved.adjustments.map((item) => (
                    <li
                      className="text-data text-muted-foreground flex items-center gap-2 font-mono tabular-nums"
                      key={item.token}
                    >
                      <span
                        className="border-border size-4 rounded-sm border"
                        style={{
                          background: normalizeHex(item.from) ?? undefined,
                        }}
                      />
                      <span
                        className="border-border size-4 rounded-sm border"
                        style={{ background: item.to }}
                      />
                      {item.token === "accent" ? "Button" : "Link"}{" "}
                      {formatRatio(item.fromRatio)} to{" "}
                      {formatRatio(item.toRatio)}
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="text-body-sm text-muted-foreground text-pretty">
                Your colour passes as it is.
              </p>
            )}
          </div>
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <StoreThemeProvider
            className="bg-store-bg text-store-fg font-store-body border-border block overflow-hidden rounded-xl border"
            scope="design-playground"
            theme={theme}
          >
            <div className="h-160 overflow-hidden">
              <StoreLayout
                action={SAMPLE_ACTION}
                layout={theme.layout}
                line={SAMPLE_LINE}
                name="Ada’s shelf"
                products={SAMPLE_PRODUCTS}
              />
            </div>
            <MockStore />
          </StoreThemeProvider>
          <Accordion collapsible type="single">
            <AccordionItem value="css">
              <AccordionTrigger>CSS variables</AccordionTrigger>
              <AccordionContent>
                <pre className="bg-muted text-code overflow-x-auto rounded-md p-4 font-mono">
                  {css}
                </pre>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>
      </div>
    </div>
  );
}
