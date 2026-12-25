import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

// Guardrail for the design system (docs/design-system).
// Tailwind silently drops a colour class whose colour isn't defined, so a
// typo like `bg-success-50` renders as nothing. This test fails on any such
// class so it can't ship again.

const SRC = join(import.meta.dir, "..");
const GLOBALS = join(SRC, "app", "globals.css");

const TAILWIND_PALETTES = [
  "slate",
  "gray",
  "zinc",
  "neutral",
  "stone",
  "red",
  "orange",
  "amber",
  "yellow",
  "lime",
  "green",
  "emerald",
  "teal",
  "cyan",
  "sky",
  "blue",
  "indigo",
  "violet",
  "purple",
  "fuchsia",
  "pink",
  "rose",
];
const SHADES = [
  "50",
  "100",
  "200",
  "300",
  "400",
  "500",
  "600",
  "700",
  "800",
  "900",
  "950",
];
const BUILT_IN = ["inherit", "current", "transparent", "black", "white"];

const COLOR_PREFIXES =
  "bg|text|border-[trblxyse]|border|from|to|via|ring|fill|stroke|outline|divide|placeholder|decoration|caret";

// Utilities that share a prefix with colour utilities but aren't colours.
const NOT_COLORS = new Set([
  "xs",
  "sm",
  "base",
  "lg",
  "xl",
  "2xl",
  "3xl",
  "4xl",
  "5xl",
  "6xl",
  "7xl",
  "8xl",
  "9xl",
  "left",
  "right",
  "center",
  "justify",
  "start",
  "end",
  "wrap",
  "nowrap",
  "balance",
  "pretty",
  "ellipsis",
  "clip",
  "none",
  "solid",
  "dashed",
  "dotted",
  "double",
  "hidden",
  "collapse",
  "separate",
  "inset",
  "offset",
  "auto",
  "contain",
  "cover",
  "fixed",
  "local",
  "scroll",
  "repeat",
  "no-repeat",
  "x",
  "y",
  "t",
  "b",
  "l",
  "r",
  "s",
  "e",
]);

const CLASS_RE = new RegExp(
  `(?<![\\w-])(?:[a-z0-9-]+:)*(?<prefix>${COLOR_PREFIXES})-(?<name>[a-z][a-z0-9-]*?)(?:/\\d+)?(?![\\w-])`,
  "gu"
);
// biome-ignore lint/style/useNamedCaptureGroup: the tsconfig target has no named groups in regex literals
const THEME_COLOR_RE = /--color-([a-z0-9-]+):/gu;
// biome-ignore lint/style/useNamedCaptureGroup: the tsconfig target has no named groups in regex literals
const THEME_TEXT_RE = /--text-([a-z0-9]+(?:-[a-z0-9]+)*):/gu;
const GRADIENT_RE = /^(?:gradient|linear|radial|conic)-/u;
const RING_OFFSET_RE = /^offset-/u;
const BORDER_WIDTH_RE = /^[trblxyse]-\d/u;

function knownColors(): Set<string> {
  const css = readFileSync(GLOBALS, "utf8");
  const known = new Set<string>(BUILT_IN);
  for (const match of css.matchAll(THEME_COLOR_RE)) {
    known.add(match[1]);
  }
  for (const palette of TAILWIND_PALETTES) {
    for (const shade of SHADES) {
      known.add(`${palette}-${shade}`);
    }
  }
  return known;
}

// Type scale steps such as `text-title-1` are sizes, not colours.
function typeSizes(): Set<string> {
  const css = readFileSync(GLOBALS, "utf8");
  const sizes = new Set<string>();
  for (const match of css.matchAll(THEME_TEXT_RE)) {
    sizes.add(match[1]);
  }
  return sizes;
}

function sourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      out.push(...sourceFiles(path));
    } else if (
      (name.endsWith(".tsx") || name.endsWith(".ts")) &&
      !name.endsWith(".test.ts") &&
      // The /design page and its token tables list token names as strings.
      !path.endsWith(join("app", "design", "page.tsx")) &&
      !path.endsWith(join("app", "design", "tokens-section.tsx"))
    ) {
      out.push(path);
    }
  }
  return out;
}

const TRANSITION_RE = /transition-\[[^\]]*\]/gu;

describe("design tokens", () => {
  test("every colour class points at a defined colour", () => {
    const known = knownColors();
    const sizes = typeSizes();
    const undefinedClasses: string[] = [];

    for (const file of sourceFiles(SRC)) {
      // What a transition lists are CSS properties, not colours.
      const text = readFileSync(file, "utf8").replaceAll(TRANSITION_RE, "");
      for (const match of text.matchAll(CLASS_RE)) {
        const prefix = match.groups?.prefix ?? "";
        const name = match.groups?.name ?? "";
        if (
          known.has(name) ||
          NOT_COLORS.has(name) ||
          (prefix === "text" && sizes.has(name)) ||
          GRADIENT_RE.test(name) ||
          (prefix === "ring" && RING_OFFSET_RE.test(name)) ||
          (prefix === "border" && BORDER_WIDTH_RE.test(name))
        ) {
          continue;
        }
        undefinedClasses.push(
          `${file.replace(`${SRC}/`, "src/")}: ${prefix}-${name}`
        );
      }
    }

    expect(undefinedClasses).toEqual([]);
  });
});
