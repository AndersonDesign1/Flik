"use client";

import { PlayIcon as Play } from "@phosphor-icons/react/ssr";
import { useAnimate, useReducedMotion } from "motion/react";
import type { CSSProperties } from "react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { DURATION, EASING } from "@/lib/design-system";
import type { Rgb } from "@/lib/store-theme/color";
import {
  composite,
  contrastRatio,
  formatRatio,
  parseCssColorAlpha,
  toHex,
} from "@/lib/store-theme/color";
import { cn } from "@/lib/utils";

// Tokens as the browser resolves them, read from globals.css at runtime.

type Mode = "light" | "dark";

interface ColourItem {
  /** Ground the colour sits on. */
  bg: string;
  /** The colour being checked, as text (or a fill for graphics). */
  fg: string;
  kind: "text" | "fill";
  /** The contrast it must reach: 4.5 for text, 3 for graphics and edges. */
  min: number | null;
  name: string;
}

const text = (name: string, bg: string, fg = name): ColourItem => ({
  name,
  bg,
  fg,
  kind: "text",
  min: 4.5,
});
const fill = (name: string, bg: string, min: number | null): ColourItem => ({
  name,
  bg,
  fg: name,
  kind: "fill",
  min,
});

const COLOUR_GROUPS: { items: ColourItem[]; title: string }[] = [
  {
    title: "Grounds",
    items: [
      text("canvas", "canvas", "foreground"),
      text("background", "background", "foreground"),
      text("card", "card", "card-foreground"),
      text("muted", "muted", "muted-foreground"),
      text("popover", "popover", "popover-foreground"),
      text("accent", "accent", "accent-foreground"),
    ],
  },
  {
    title: "Ink and brand",
    items: [
      text("primary", "primary", "primary-foreground"),
      text("primary-hover", "primary-hover", "primary-foreground"),
      text("brand", "brand", "brand-foreground"),
      text("brand-hover", "brand-hover", "brand-foreground"),
      text("brand-soft", "brand-soft", "brand-soft-foreground"),
      text("inverse", "inverse", "inverse-foreground"),
      text("band", "band", "band-foreground"),
    ],
  },
  {
    title: "Text and edges",
    items: [
      text("foreground", "background"),
      text("muted-foreground", "background"),
      text("link", "background"),
      fill("ring", "background", 3),
      fill("border-strong", "background", 3),
      fill("border", "background", null),
      fill("input", "background", null),
    ],
  },
  {
    title: "Status",
    items: [
      text("success", "success-subtle"),
      text("warning", "warning-subtle"),
      text("danger", "danger-subtle"),
      text("info", "info-subtle"),
      text("destructive", "destructive", "destructive-foreground"),
    ],
  },
  {
    title: "Icon tiles",
    items: ["violet", "blue", "pink", "orange", "green", "gray"].map((hue) =>
      text(`tile-${hue}`, `tile-${hue}-bg`, `tile-${hue}-fg`)
    ),
  },
  {
    title: "Charts",
    items: [
      fill("chart-1", "card", 3),
      fill("chart-2", "card", 3),
      fill("chart-3", "card", 3),
      fill("chart-4", "card", 3),
      fill("chart-5", "card", null),
      fill("chart-bar", "card", null),
    ],
  },
];

const ALL_TOKENS = [
  ...new Set(
    COLOUR_GROUPS.flatMap((group) =>
      group.items.flatMap((item) => [item.bg, item.fg])
    ).concat("background")
  ),
];

type Resolved = Partial<
  Record<string, { alpha: number; raw: string; rgb: Rgb }>
>;

/**
 * Renders hidden probes in <body>, outside the page's own theme toggle, and
 * reads every token in light and dark from them.
 */
function useResolvedTokens() {
  const [host, setHost] = useState<HTMLElement | null>(null);
  const [values, setValues] = useState<Record<Mode, Resolved> | null>(null);
  const probes = useRef<Record<Mode, HTMLDivElement | null>>({
    light: null,
    dark: null,
  });

  useEffect(() => {
    setHost(document.body);
  }, []);

  useEffect(() => {
    if (!host) {
      return;
    }
    const read = (root: HTMLDivElement | null): Resolved => {
      const out: Resolved = {};
      for (const span of root?.querySelectorAll<HTMLElement>("[data-token]") ??
        []) {
        const token = span.dataset.token ?? "";
        const style = getComputedStyle(span);
        const parsed = parseCssColorAlpha(style.color);
        if (parsed) {
          out[token] = {
            ...parsed,
            raw: style.getPropertyValue(`--${token}`).trim(),
          };
        }
      }
      return out;
    };
    setValues({
      light: read(probes.current.light),
      dark: read(probes.current.dark),
    });
  }, [host]);

  const portal = host
    ? createPortal(
        <div aria-hidden="true" hidden>
          {(["light", "dark"] as const).map((mode) => (
            <div
              className={mode === "dark" ? "dark" : undefined}
              key={mode}
              ref={(node) => {
                probes.current[mode] = node;
              }}
            >
              {ALL_TOKENS.map((token) => (
                <span
                  data-token={token}
                  key={token}
                  style={{ color: `var(--${token})` }}
                />
              ))}
            </div>
          ))}
        </div>,
        host
      )
    : null;

  return { portal, values };
}

function opaque(
  token: string,
  resolved: Resolved,
  ground: Rgb | undefined
): Rgb | null {
  const value = resolved[token];
  if (!value) {
    return null;
  }
  if (value.alpha >= 1) {
    return value.rgb;
  }
  return ground ? composite(value, ground) : null;
}

function Swatch({
  compact = false,
  item,
  resolved,
}: {
  /** Puts the ratio and badge on their own lines, for two columns on a phone. */
  compact?: boolean;
  item: ColourItem;
  resolved: Resolved;
}) {
  const page = resolved.background?.rgb;
  const bg = opaque(item.bg, resolved, page);
  const fg = bg ? opaque(item.fg, resolved, bg) : null;
  if (!(bg && fg)) {
    return <span className="text-muted-foreground text-caption">Reading…</span>;
  }
  const ratio = contrastRatio(fg, bg);
  const passes = item.min === null || ratio >= item.min;
  const swatch: CSSProperties =
    item.kind === "text"
      ? { background: toHex(bg), color: toHex(fg) }
      : { background: toHex(bg) };
  return (
    <div className="flex items-center gap-3">
      <span
        className="border-border text-label flex size-11 shrink-0 items-center justify-center rounded-md border"
        style={swatch}
      >
        {item.kind === "text" ? (
          "Aa"
        ) : (
          <span
            className="size-5 rounded-sm"
            style={{ background: toHex(fg) }}
          />
        )}
      </span>
      <div className="flex min-w-0 flex-col gap-1">
        <span className="text-code font-mono tabular-nums">
          {resolved[item.fg]?.raw.startsWith("#")
            ? resolved[item.fg]?.raw
            : toHex(fg)}
        </span>
        <span
          className={
            compact
              ? "flex flex-col items-start gap-1"
              : "flex items-center gap-2"
          }
        >
          <span className="text-data text-muted-foreground font-mono tabular-nums">
            {formatRatio(ratio)}
          </span>
          {item.min === null ? null : (
            <Badge variant={passes ? "success" : "warning"}>
              {passes ? `Passes ${item.min}` : `Under ${item.min}`}
            </Badge>
          )}
        </span>
      </div>
    </div>
  );
}

function TokenName({ item }: { item: ColourItem }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-code font-mono">{item.name}</span>
      <span className="text-caption text-muted-foreground">
        {item.fg === item.name ? `on ${item.bg}` : `with ${item.fg}`}
      </span>
    </div>
  );
}

export function ColourTokens() {
  const { portal, values: resolved } = useResolvedTokens();
  return (
    <div className="flex flex-col gap-10">
      {portal}
      <p className="text-body-sm text-muted-foreground max-w-2xl text-pretty">
        Each colour is read from globals.css in the browser, in both themes. The
        ratio is the colour against its ground: text needs 4.5:1, rings and
        chart marks 3:1.
      </p>
      {COLOUR_GROUPS.map((group) => (
        <div className="flex flex-col gap-3" key={group.title}>
          <h3 className="text-title-3 text-balance">{group.title}</h3>
          <ul className="flex flex-col gap-6 sm:hidden">
            {group.items.map((item) => (
              <li className="flex flex-col gap-3" key={item.name}>
                <TokenName item={item} />
                <div className="grid grid-cols-2 gap-4">
                  {(["light", "dark"] as const).map((mode) => (
                    <div className="flex flex-col gap-1" key={mode}>
                      <span className="text-caption text-muted-foreground">
                        {mode === "light" ? "Light" : "Dark"}
                      </span>
                      {resolved ? (
                        <Swatch compact item={item} resolved={resolved[mode]} />
                      ) : null}
                    </div>
                  ))}
                </div>
              </li>
            ))}
          </ul>
          <div className="hidden sm:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Token</TableHead>
                  <TableHead>Light</TableHead>
                  <TableHead>Dark</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {group.items.map((item) => (
                  <TableRow key={item.name}>
                    <TableCell>
                      <TokenName item={item} />
                    </TableCell>
                    {(["light", "dark"] as const).map((mode) => (
                      <TableCell key={mode}>
                        {resolved ? (
                          <Swatch item={item} resolved={resolved[mode]} />
                        ) : null}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      ))}
    </div>
  );
}

const TYPE_SCALE = [
  {
    name: "display-2xl",
    className: "font-display text-display-2xl",
    sample: "Sell in a Flik.",
  },
  {
    name: "display-xl",
    className: "font-display text-display-xl",
    sample: "Ada’s preset shop",
  },
  {
    name: "display-lg",
    className: "font-display text-display-lg",
    sample: "Get paid within 24 hours",
  },
  {
    name: "display-md",
    className: "font-display text-display-md",
    sample: "Simple pricing that grows with you",
  },
  { name: "title-1", className: "text-title-1", sample: "Overview" },
  { name: "title-2", className: "text-title-2", sample: "Payout settings" },
  { name: "title-3", className: "text-title-3", sample: "Total revenue" },
  {
    name: "body-lg",
    className: "text-body-lg",
    sample: "Sell templates, courses and presets from your own store.",
  },
  {
    name: "body",
    className: "text-body",
    sample: "Your payout lands in 3 to 5 business days on Starter.",
  },
  {
    name: "body-sm",
    className: "text-body-sm",
    sample: "The dashboard reads at 14px.",
  },
  { name: "label", className: "text-label", sample: "Product name" },
  {
    name: "caption",
    className: "text-caption text-muted-foreground",
    sample: "Updated 2 min ago",
  },
  {
    name: "metric-xl",
    className: "text-metric-xl tabular-nums",
    sample: "$12,480.00",
  },
  { name: "metric", className: "text-metric tabular-nums", sample: "312" },
  {
    name: "overline",
    className: "text-overline text-muted-foreground font-mono uppercase",
    sample: "Recent orders",
  },
  {
    name: "data",
    className: "text-data text-muted-foreground font-mono tabular-nums",
    sample: "Dec 20, 2:14 PM",
  },
  {
    name: "code",
    className: "text-code font-mono",
    sample: "flik.store/ada-presets",
  },
] as const;

/** Reads a few computed properties from each element once it mounts. */
function useComputed<T extends string>(
  keys: readonly T[],
  read: (style: CSSStyleDeclaration) => string
) {
  const refs = useRef<Partial<Record<T, HTMLElement | null>>>({});
  const [values, setValues] = useState<Partial<Record<T, string>>>({});
  useEffect(() => {
    const out: Partial<Record<T, string>> = {};
    for (const key of keys) {
      const node = refs.current[key];
      if (node) {
        out[key] = read(getComputedStyle(node));
      }
    }
    setValues(out);
  }, [keys, read]);
  const bind = (key: T) => (node: HTMLElement | null) => {
    refs.current[key] = node;
  };
  return { bind, values };
}

const TYPE_KEYS = TYPE_SCALE.map((step) => step.name);
const readType = (style: CSSStyleDeclaration) =>
  `${Number.parseFloat(style.fontSize)}/${style.lineHeight === "normal" ? "normal" : Number.parseFloat(style.lineHeight)} · ${style.fontWeight}`;

export function TypeTokens() {
  const { bind, values } = useComputed(TYPE_KEYS, readType);
  return (
    <div className="divide-border divide-y">
      {TYPE_SCALE.map((step) => (
        <div
          className="flex flex-col gap-2 py-4 sm:flex-row sm:items-baseline sm:gap-6"
          key={step.name}
        >
          <div className="flex w-40 shrink-0 flex-col gap-1">
            <span className="text-code font-mono">text-{step.name}</span>
            <span className="text-data text-muted-foreground font-mono tabular-nums">
              {values[step.name] ?? "…"}
            </span>
          </div>
          <span className={step.className} ref={bind(step.name)}>
            {step.sample}
          </span>
        </div>
      ))}
    </div>
  );
}

const SPACE = [
  { name: "1", className: "w-1" },
  { name: "2", className: "w-2" },
  { name: "3", className: "w-3" },
  { name: "4", className: "w-4" },
  { name: "5", className: "w-5" },
  { name: "6", className: "w-6" },
  { name: "8", className: "w-8" },
  { name: "10", className: "w-10" },
  { name: "12", className: "w-12" },
  { name: "16", className: "w-16" },
  { name: "24", className: "w-24" },
] as const;

const RADII = [
  { name: "sm", className: "rounded-sm", use: "Small marks" },
  { name: "md", className: "rounded-md", use: "Controls, nav items, tiles" },
  { name: "lg", className: "rounded-lg", use: "Cards, tables, toasts" },
  { name: "xl", className: "rounded-xl", use: "Content panel, dialogs" },
  { name: "2xl", className: "rounded-2xl", use: "Hero panel, plan cards" },
  { name: "full", className: "rounded-full", use: "Badges, chips, avatars" },
] as const;

const SHADOWS = [
  { name: "xs", className: "shadow-xs", use: "Buttons, inputs, the panel" },
  { name: "sm", className: "shadow-sm", use: "Raised rows" },
  { name: "md", className: "shadow-md", use: "Menus, toasts, tooltips" },
  { name: "lg", className: "shadow-lg", use: "Dialogs, floating cards" },
  { name: "window", className: "shadow-window", use: "The product window" },
] as const;

const SPACE_KEYS = SPACE.map((step) => step.name);
const RADIUS_KEYS = RADII.map((step) => step.name);
const readWidth = (style: CSSStyleDeclaration) =>
  `${Number.parseFloat(style.width)}px`;
const readRadius = (style: CSSStyleDeclaration) => style.borderTopLeftRadius;

export function ShapeTokens() {
  const space = useComputed(SPACE_KEYS, readWidth);
  const radius = useComputed(RADIUS_KEYS, readRadius);
  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-3">
        <h3 className="text-title-3 text-balance">Spacing</h3>
        <p className="text-body-sm text-muted-foreground text-pretty">
          Tailwind’s steps. Dashboard cards sit 6 apart with 5 inside.
        </p>
        <div className="flex flex-col gap-2">
          {SPACE.map((step) => (
            <div className="flex items-center gap-4" key={step.name}>
              <span className="text-code w-10 font-mono">{step.name}</span>
              <span
                className={cn("bg-brand h-3 rounded-sm", step.className)}
                ref={space.bind(step.name)}
              />
              <span className="text-data text-muted-foreground font-mono tabular-nums">
                {space.values[step.name] ?? "…"}
              </span>
            </div>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-3">
        <h3 className="text-title-3 text-balance">Radius</h3>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {RADII.map((step) => (
            <div className="flex flex-col gap-2" key={step.name}>
              <span
                className={cn(
                  "border-border-strong bg-muted h-16 border",
                  step.className
                )}
                ref={radius.bind(step.name)}
              />
              <span className="text-code font-mono">rounded-{step.name}</span>
              <span className="text-data text-muted-foreground font-mono tabular-nums">
                {radius.values[step.name] ?? "…"}
              </span>
              <span className="text-caption text-muted-foreground">
                {step.use}
              </span>
            </div>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-3">
        <h3 className="text-title-3 text-balance">Shadow</h3>
        <p className="text-body-sm text-muted-foreground text-pretty">
          Edges before shadows. Cards have a hairline and no shadow.
        </p>
        <div className="bg-canvas grid grid-cols-2 gap-6 rounded-xl p-6 sm:grid-cols-3 lg:grid-cols-5">
          {SHADOWS.map((step) => (
            <div className="flex flex-col gap-3" key={step.name}>
              <span
                className={cn("bg-background h-16 rounded-lg", step.className)}
              />
              <span className="text-code font-mono">shadow-{step.name}</span>
              <span className="text-caption text-muted-foreground">
                {step.use}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

type Cubic = [number, number, number, number];

const MOTION_ROWS: {
  detail: string;
  duration: number;
  ease: Cubic;
  name: string;
}[] = [
  {
    name: "DURATION.instant",
    detail: "Press feedback, ticks",
    duration: DURATION.instant,
    ease: [...EASING.outQuart],
  },
  {
    name: "DURATION.fast",
    detail: "Hovers, tooltips, exits",
    duration: DURATION.fast,
    ease: [...EASING.outQuart],
  },
  {
    name: "DURATION.normal",
    detail: "Menus, toggles, the segmented pill",
    duration: DURATION.normal,
    ease: [...EASING.outQuart],
  },
  {
    name: "DURATION.slow",
    detail: "Dialogs, toasts, chart bars",
    duration: DURATION.slow,
    ease: [...EASING.outQuart],
  },
  {
    name: "DURATION.slower",
    detail: "First load of the dashboard",
    duration: DURATION.slower,
    ease: [...EASING.outQuart],
  },
  {
    name: "EASING.outExpo",
    detail: "Reveals, the hero, dialogs",
    duration: DURATION.hero,
    ease: [...EASING.outExpo],
  },
  {
    name: "EASING.inOut",
    detail: "Things crossing the screen",
    duration: DURATION.hero,
    ease: [...EASING.inOut],
  },
  {
    name: "EASING.in",
    detail: "Exits only",
    duration: DURATION.slow,
    ease: [...EASING.in],
  },
];

const TRAVEL = 176;

function MotionRow({
  row,
  signal,
}: {
  row: (typeof MOTION_ROWS)[number];
  signal: number;
}) {
  const [scope, animate] = useAnimate<HTMLSpanElement>();
  const reduce = useReducedMotion();

  const play = () => {
    if (!scope.current) {
      return;
    }
    if (reduce) {
      animate(
        scope.current,
        { opacity: [0.2, 1] },
        { duration: DURATION.fast }
      );
      return;
    }
    animate(
      scope.current,
      { x: [0, TRAVEL] },
      { duration: row.duration, ease: row.ease }
    );
  };

  // "Play all" bumps the signal; each row replays once.
  const last = useRef(signal);
  useEffect(() => {
    if (signal !== last.current) {
      last.current = signal;
      play();
    }
  });

  return (
    <TableRow>
      <TableCell>
        <span className="text-code font-mono">{row.name}</span>
      </TableCell>
      <TableCell>
        <span className="text-data text-muted-foreground font-mono tabular-nums">
          {Math.round(row.duration * 1000)}ms
        </span>
      </TableCell>
      <TableCell>
        <span className="text-body-sm text-muted-foreground">{row.detail}</span>
      </TableCell>
      <TableCell>
        <span className="bg-muted relative flex h-4 w-48 items-center rounded-full">
          <span className="bg-brand size-4 rounded-full" ref={scope} />
        </span>
      </TableCell>
      <TableCell>
        <Button
          aria-label={`Play ${row.name}`}
          onClick={play}
          size="icon"
          variant="ghost"
        >
          <Play />
        </Button>
      </TableCell>
    </TableRow>
  );
}

export function MotionTokens() {
  const reduce = useReducedMotion();
  const [signal, setSignal] = useState(0);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-body-sm text-muted-foreground max-w-xl text-pretty">
          The values in src/lib/design-system.ts. Only transform and opacity
          move.{" "}
          {reduce
            ? "Reduced motion is on, so each row fades instead of travelling."
            : "With reduced motion on, each row fades instead."}
        </p>
        <Button onClick={() => setSignal((n) => n + 1)} variant="outline">
          <Play />
          Play all
        </Button>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Token</TableHead>
            <TableHead>Time</TableHead>
            <TableHead>Use</TableHead>
            <TableHead>Preview</TableHead>
            <TableHead>
              <span className="sr-only">Play</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {MOTION_ROWS.map((row) => (
            <MotionRow key={row.name} row={row} signal={signal} />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
