// Store themes: what a creator can change about their own store, and the
// CSS variables that change it. Only `--store-*` variables are written, so
// Flik's own app tokens are never touched.

import {
  contrastRatio,
  ensureContrast,
  mixHex,
  normalizeHex,
  parseHex,
  shiftLightness,
  toOklch,
} from "./color";

export const STORE_BASES = ["light", "dark", "warm"] as const;
export type StoreBase = (typeof STORE_BASES)[number];

export const STORE_CORNERS = ["sharp", "soft", "round"] as const;
export type StoreCorners = (typeof STORE_CORNERS)[number];

export const STORE_BUTTON_STYLES = ["filled", "outline"] as const;
export type StoreButtonStyle = (typeof STORE_BUTTON_STYLES)[number];

export const STORE_LAYOUTS = [
  "shelf",
  "magazine",
  "tabletop",
  "index",
] as const;
export type StoreLayoutName = (typeof STORE_LAYOUTS)[number];

export const STORE_FONT_PAIRINGS = [
  "flik",
  "editorial",
  "classic",
  "friendly",
  "technical",
] as const;
export type StoreFontPairing = (typeof STORE_FONT_PAIRINGS)[number];

export interface StoreTheme {
  /** Any hex colour the creator picks, like `#e4572e`. */
  accent: string;
  base: StoreBase;
  buttons: StoreButtonStyle;
  corners: StoreCorners;
  fonts: StoreFontPairing;
  /** How the page is built: where things stand, not only how they look. */
  layout: StoreLayoutName;
}

/** Flik's own look. Stores without a saved theme use this. */
export const DEFAULT_STORE_THEME: StoreTheme = {
  accent: "#6d28d9",
  base: "light",
  buttons: "filled",
  corners: "soft",
  fonts: "flik",
  layout: "shelf",
};

/** WCAG AA for body text. Store text and links never go below it. */
export const MIN_TEXT_CONTRAST = 4.5;

interface BasePalette {
  bg: string;
  border: string;
  fg: string;
  label: string;
  muted: string;
  /** How much accent goes into the soft tint behind badges and hovers. */
  softMix: number;
  surface: string;
}

export const STORE_BASE_PALETTES: Record<StoreBase, BasePalette> = {
  light: {
    label: "Light",
    bg: "#ffffff",
    surface: "#f6f6f5",
    fg: "#191918",
    muted: "#52524d",
    border: "#e8e8e5",
    softMix: 0.1,
  },
  dark: {
    label: "Dark",
    bg: "#121211",
    surface: "#1c1c1a",
    fg: "#f6f6f5",
    muted: "#a1a19c",
    border: "#2c2c29",
    softMix: 0.2,
  },
  warm: {
    label: "Warm",
    bg: "#faf6ee",
    surface: "#f2ebdd",
    fg: "#2b2118",
    muted: "#5f5244",
    border: "#e4d9c6",
    softMix: 0.12,
  },
};

/** Ink for text on the accent: one light, one dark. */
const ON_ACCENT_LIGHT = "#ffffff";
const ON_ACCENT_DARK = "#141413";

export const STORE_CORNER_RADII: Record<
  StoreCorners,
  { card: string; control: string; label: string }
> = {
  sharp: { label: "Sharp", control: "0px", card: "0px" },
  soft: { label: "Soft", control: "8px", card: "12px" },
  round: { label: "Round", control: "9999px", card: "24px" },
};

/** Each layout's name and the stores it suits, in a few words. */
export const STORE_LAYOUT_INFO: Record<
  StoreLayoutName,
  { label: string; suits: string }
> = {
  shelf: {
    label: "Shelf",
    suits: "Products stand side by side, like in a shop.",
  },
  magazine: {
    label: "Magazine",
    suits: "One cover story, the rest as contents.",
  },
  tabletop: {
    label: "Tabletop",
    suits: "Everything laid out at once, big and small.",
  },
  index: {
    label: "Index",
    suits: "A list you read down. Best with many products.",
  },
};

export interface FontPairingInfo {
  body: string;
  /** CSS value for everything else. */
  bodyFamily: string;
  display: string;
  /** CSS value for headings, names and prices. */
  displayFamily: string;
  label: string;
  /** Who the pairing suits, in a few words. */
  suits: string;
}

export const STORE_FONT_INFO: Record<StoreFontPairing, FontPairingInfo> = {
  flik: {
    label: "Flik",
    display: "Bricolage Grotesque",
    body: "Geist",
    displayFamily: "var(--font-bricolage), var(--font-geist-sans), sans-serif",
    bodyFamily: "var(--font-geist-sans), ui-sans-serif, system-ui, sans-serif",
    suits: "Any store. Matches Flik.",
  },
  editorial: {
    label: "Editorial",
    display: "Fraunces",
    body: "Inter",
    displayFamily: "var(--font-store-fraunces), Georgia, serif",
    bodyFamily: "var(--font-store-inter), ui-sans-serif, system-ui, sans-serif",
    suits: "Writers, courses and guides.",
  },
  classic: {
    label: "Classic",
    display: "Playfair Display",
    body: "Source Sans 3",
    displayFamily: "var(--font-store-playfair), Georgia, serif",
    bodyFamily:
      "var(--font-store-source-sans), ui-sans-serif, system-ui, sans-serif",
    suits: "Photo presets, art and fashion.",
  },
  friendly: {
    label: "Friendly",
    display: "Nunito",
    body: "Nunito",
    displayFamily: "var(--font-store-nunito), ui-rounded, sans-serif",
    bodyFamily: "var(--font-store-nunito), ui-rounded, sans-serif",
    suits: "Craft, kids and hobby stores.",
  },
  technical: {
    label: "Technical",
    display: "JetBrains Mono",
    body: "Inter",
    displayFamily: "var(--font-store-jetbrains), ui-monospace, monospace",
    bodyFamily: "var(--font-store-inter), ui-sans-serif, system-ui, sans-serif",
    suits: "Code, templates and dev tools.",
  },
};

export type StoreThemeVariable =
  | "--store-bg"
  | "--store-surface"
  | "--store-fg"
  | "--store-muted"
  | "--store-border"
  | "--store-accent"
  | "--store-accent-hover"
  | "--store-accent-foreground"
  | "--store-accent-soft"
  | "--store-accent-soft-foreground"
  | "--store-link"
  | "--store-ring"
  | "--store-button"
  | "--store-button-foreground"
  | "--store-button-border"
  | "--store-button-hover"
  | "--store-button-hover-foreground"
  | "--store-radius"
  | "--store-radius-card"
  | "--store-font-display"
  | "--store-font-body";

export type StoreThemeVars = Record<StoreThemeVariable, string>;

export interface StoreThemeAdjustment {
  /** What the creator picked. */
  from: string;
  /** The contrast the picked colour had. */
  fromRatio: number;
  reason: "accent-text" | "link-text" | "invalid-colour";
  /** The colour used instead. */
  to: string;
  token: "accent" | "link";
  toRatio: number;
}

export interface ResolvedStoreTheme {
  adjustments: StoreThemeAdjustment[];
  theme: StoreTheme;
  vars: StoreThemeVars;
}

const HOVER_STEP = 0.06;

function isOneOf<T extends string>(
  list: readonly T[],
  value: unknown
): value is T {
  return (
    typeof value === "string" && (list as readonly string[]).includes(value)
  );
}

/**
 * Fills in anything missing or unknown with Flik's default, so a saved
 * theme from an older version (or a bad value) still renders.
 */
export function normalizeStoreTheme(
  input: Partial<StoreTheme> | null | undefined
): StoreTheme {
  const theme = input ?? {};
  return {
    accent:
      typeof theme.accent === "string"
        ? theme.accent
        : DEFAULT_STORE_THEME.accent,
    base: isOneOf(STORE_BASES, theme.base)
      ? theme.base
      : DEFAULT_STORE_THEME.base,
    buttons: isOneOf(STORE_BUTTON_STYLES, theme.buttons)
      ? theme.buttons
      : DEFAULT_STORE_THEME.buttons,
    corners: isOneOf(STORE_CORNERS, theme.corners)
      ? theme.corners
      : DEFAULT_STORE_THEME.corners,
    fonts: isOneOf(STORE_FONT_PAIRINGS, theme.fonts)
      ? theme.fonts
      : DEFAULT_STORE_THEME.fonts,
    layout: isOneOf(STORE_LAYOUTS, theme.layout)
      ? theme.layout
      : DEFAULT_STORE_THEME.layout,
  };
}

/**
 * Picks the accent fill and its text colour. Keeps the creator's colour
 * when light or dark text reaches 4.5:1 on it; otherwise moves the colour
 * the shorter way (darker under light text, lighter under dark text).
 */
function resolveAccentFill(accent: string): {
  fill: string;
  foreground: string;
} {
  const onLight = contrastRatio(ON_ACCENT_LIGHT, accent);
  const onDark = contrastRatio(ON_ACCENT_DARK, accent);
  if (onLight >= MIN_TEXT_CONTRAST || onDark >= MIN_TEXT_CONTRAST) {
    return {
      fill: accent,
      foreground: onLight >= onDark ? ON_ACCENT_LIGHT : ON_ACCENT_DARK,
    };
  }
  const darker = ensureContrast(
    accent,
    ON_ACCENT_LIGHT,
    MIN_TEXT_CONTRAST,
    "darker"
  );
  const lighter = ensureContrast(
    accent,
    ON_ACCENT_DARK,
    MIN_TEXT_CONTRAST,
    "lighter"
  );
  const lightness = (hex: string) => {
    const rgb = parseHex(hex);
    return rgb ? toOklch(rgb).l : 0;
  };
  const distance = (hex: string) =>
    Math.abs(lightness(hex) - lightness(accent));
  return distance(darker) <= distance(lighter)
    ? { fill: darker, foreground: ON_ACCENT_LIGHT }
    : { fill: lighter, foreground: ON_ACCENT_DARK };
}

/**
 * Turns a store theme into `--store-*` CSS variables, adjusting the accent
 * where text on it, or the accent used as text, would fall under 4.5:1.
 * Pure: the same theme always gives the same result.
 */
export function resolveStoreTheme(
  input: Partial<StoreTheme> | null | undefined
): ResolvedStoreTheme {
  const theme = normalizeStoreTheme(input);
  const base = STORE_BASE_PALETTES[theme.base];
  const radii = STORE_CORNER_RADII[theme.corners];
  const fonts = STORE_FONT_INFO[theme.fonts];
  const adjustments: StoreThemeAdjustment[] = [];

  let picked = normalizeHex(theme.accent);
  if (!picked) {
    adjustments.push({
      token: "accent",
      reason: "invalid-colour",
      from: theme.accent,
      to: DEFAULT_STORE_THEME.accent,
      fromRatio: 0,
      toRatio: contrastRatio(DEFAULT_STORE_THEME.accent, ON_ACCENT_LIGHT),
    });
    picked = DEFAULT_STORE_THEME.accent;
  }

  const { fill, foreground } = resolveAccentFill(picked);
  if (fill !== picked) {
    adjustments.push({
      token: "accent",
      reason: "accent-text",
      from: picked,
      to: fill,
      fromRatio: Math.max(
        contrastRatio(picked, ON_ACCENT_LIGHT),
        contrastRatio(picked, ON_ACCENT_DARK)
      ),
      toRatio: contrastRatio(fill, foreground),
    });
  }

  // Hover moves away from the text colour, so contrast only goes up.
  const hover = shiftLightness(
    fill,
    foreground === ON_ACCENT_LIGHT ? -HOVER_STEP : HOVER_STEP
  );

  // Links and prices use the accent as text on the store background and on
  // cards (the surface), so it has to pass on whichever of the two is harder.
  const towardsText = theme.base === "dark" ? "lighter" : "darker";
  const harder =
    contrastRatio(picked, base.surface) < contrastRatio(picked, base.bg)
      ? base.surface
      : base.bg;
  let link = ensureContrast(picked, harder, MIN_TEXT_CONTRAST, towardsText);
  const other = harder === base.bg ? base.surface : base.bg;
  link = ensureContrast(link, other, MIN_TEXT_CONTRAST, towardsText);
  if (link !== picked) {
    adjustments.push({
      token: "link",
      reason: "link-text",
      from: picked,
      to: link,
      fromRatio: contrastRatio(picked, harder),
      toRatio: Math.min(
        contrastRatio(link, base.bg),
        contrastRatio(link, base.surface)
      ),
    });
  }

  const soft = mixHex(fill, base.bg, base.softMix);
  const softForeground = ensureContrast(
    link,
    soft,
    MIN_TEXT_CONTRAST,
    towardsText
  );

  const filled = theme.buttons === "filled";

  const vars: StoreThemeVars = {
    "--store-bg": base.bg,
    "--store-surface": base.surface,
    "--store-fg": base.fg,
    "--store-muted": base.muted,
    "--store-border": base.border,
    "--store-accent": fill,
    "--store-accent-hover": hover,
    "--store-accent-foreground": foreground,
    "--store-accent-soft": soft,
    "--store-accent-soft-foreground": softForeground,
    "--store-link": link,
    "--store-ring": link,
    "--store-button": filled ? fill : "transparent",
    "--store-button-foreground": filled ? foreground : link,
    "--store-button-border": filled ? fill : link,
    "--store-button-hover": filled ? hover : soft,
    "--store-button-hover-foreground": filled ? foreground : softForeground,
    "--store-radius": radii.control,
    "--store-radius-card": radii.card,
    "--store-font-display": fonts.displayFamily,
    "--store-font-body": fonts.bodyFamily,
  };

  return { theme, vars, adjustments };
}

const SCOPE_RE = /[^a-z0-9-]/gu;

/** A safe value for `data-store-theme`: lower-case letters, digits, dashes. */
export function storeThemeScope(id: string): string {
  const scope = id.toLowerCase().replace(SCOPE_RE, "-").slice(0, 64);
  return scope.length > 0 ? scope : "default";
}

/**
 * The same variables as a CSS rule scoped to `[data-store-theme="<scope>"]`,
 * for a server-rendered `<style>` (for example on a custom domain).
 */
export function storeThemeCss(
  input: Partial<StoreTheme> | null | undefined,
  scope = "default"
): string {
  const { vars } = resolveStoreTheme(input);
  const body = Object.entries(vars)
    .map(([name, value]) => `  ${name}: ${value};`)
    .join("\n");
  return `[data-store-theme="${storeThemeScope(scope)}"] {\n${body}\n}`;
}

/** One plain sentence for the creator when their colour was changed. */
export function describeAdjustments(
  adjustments: StoreThemeAdjustment[]
): string | null {
  if (adjustments.length === 0) {
    return null;
  }
  if (adjustments.some((item) => item.reason === "invalid-colour")) {
    return "That isn’t a hex colour, so your store uses Flik violet.";
  }
  const accent = adjustments.find((item) => item.token === "accent");
  const link = adjustments.find((item) => item.token === "link");
  if (accent && link) {
    return "We adjusted your colour so button text and links stay readable.";
  }
  if (accent) {
    return "We adjusted your button colour so its text stays readable.";
  }
  return "Links use a different shade of your colour so they stay readable.";
}
