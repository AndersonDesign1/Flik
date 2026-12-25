import { describe, expect, test } from "bun:test";
import { contrastRatio } from "./color";
import type { StoreTheme } from "./theme";
import {
  DEFAULT_STORE_THEME,
  describeAdjustments,
  MIN_TEXT_CONTRAST,
  normalizeStoreTheme,
  resolveStoreTheme,
  STORE_BASE_PALETTES,
  STORE_BASES,
  STORE_BUTTON_STYLES,
  STORE_CORNERS,
  STORE_FONT_PAIRINGS,
  STORE_LAYOUTS,
  storeThemeCss,
  storeThemeScope,
} from "./theme";

const theme = (overrides: Partial<StoreTheme>): StoreTheme => ({
  ...DEFAULT_STORE_THEME,
  ...overrides,
});

// A spread of colours a creator might pick: pale, mid, saturated, dark.
const ACCENTS = [
  "#6d28d9",
  "#767676",
  "#ffd400",
  "#ff9f1c",
  "#e4572e",
  "#2ec4b6",
  "#00ff00",
  "#87ceeb",
  "#f5f5f5",
  "#777777",
  "#1d1d1d",
  "#000000",
  "#ffffff",
  "#3b1f8f",
];

describe("resolveStoreTheme", () => {
  test("Flik's default theme needs no adjustment", () => {
    const { adjustments, vars } = resolveStoreTheme(DEFAULT_STORE_THEME);
    expect(adjustments).toEqual([]);
    expect(vars["--store-accent"]).toBe("#6d28d9");
    expect(vars["--store-accent-foreground"]).toBe("#ffffff");
    expect(vars["--store-link"]).toBe("#6d28d9");
  });

  test("writes only --store-* variables", () => {
    const { vars } = resolveStoreTheme(DEFAULT_STORE_THEME);
    for (const name of Object.keys(vars)) {
      expect(name.startsWith("--store-")).toBe(true);
    }
    // None of Flik's app tokens can be overridden by a store.
    for (const appToken of ["--primary", "--brand", "--background", "--ring"]) {
      expect(Object.keys(vars)).not.toContain(appToken);
    }
  });

  for (const base of STORE_BASES) {
    test(`text stays at 4.5:1 on the ${base} base for any accent`, () => {
      for (const accent of ACCENTS) {
        const { vars } = resolveStoreTheme(theme({ accent, base }));
        const pairs: [string, string][] = [
          ["--store-accent-foreground", "--store-accent"],
          ["--store-accent-foreground", "--store-accent-hover"],
          ["--store-link", "--store-bg"],
          ["--store-link", "--store-surface"],
          ["--store-accent-soft-foreground", "--store-accent-soft"],
          ["--store-fg", "--store-bg"],
          ["--store-muted", "--store-bg"],
          ["--store-fg", "--store-surface"],
          ["--store-muted", "--store-surface"],
        ];
        for (const [fg, bg] of pairs) {
          const ratio = contrastRatio(
            vars[fg as keyof typeof vars],
            vars[bg as keyof typeof vars]
          );
          if (ratio < MIN_TEXT_CONTRAST) {
            throw new Error(`${accent} on ${base}: ${fg} on ${bg} is ${ratio}`);
          }
        }
      }
    });
  }

  test("keeps a colour that already passes", () => {
    // Black text reaches 4.5:1 on this yellow, so it stays as picked.
    const { vars, adjustments } = resolveStoreTheme(
      theme({ accent: "#ffd400" })
    );
    expect(vars["--store-accent"]).toBe("#ffd400");
    expect(vars["--store-accent-foreground"]).toBe("#141413");
    expect(adjustments.some((item) => item.token === "accent")).toBe(false);
  });

  test("adjusts a mid-tone accent and reports it", () => {
    const { vars, adjustments } = resolveStoreTheme(
      theme({ accent: "#777777" })
    );
    const accent = adjustments.find((item) => item.token === "accent");
    expect(accent?.reason).toBe("accent-text");
    expect(accent?.from).toBe("#777777");
    expect(accent?.to).toBe(vars["--store-accent"]);
    expect(accent?.fromRatio).toBeLessThan(MIN_TEXT_CONTRAST);
    expect(accent?.toRatio).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
  });

  test("adjusts links on the base but not the fill", () => {
    // Yellow fills fine under dark text but is unreadable as a link on white.
    const { vars, adjustments } = resolveStoreTheme(
      theme({ accent: "#ffd400" })
    );
    expect(vars["--store-link"]).not.toBe("#ffd400");
    expect(adjustments.map((item) => item.token)).toEqual(["link"]);
    expect(describeAdjustments(adjustments)).toContain("Links");
  });

  test("lightens links on the dark base", () => {
    const { vars } = resolveStoreTheme(
      theme({ accent: "#3b1f8f", base: "dark" })
    );
    expect(contrastRatio(vars["--store-link"], "#ffffff")).toBeLessThan(
      contrastRatio("#3b1f8f", "#ffffff")
    );
  });

  test("hover moves away from the button text", () => {
    const light = resolveStoreTheme(theme({ accent: "#6d28d9" })).vars;
    expect(
      contrastRatio(light["--store-accent-hover"], "#ffffff")
    ).toBeGreaterThan(contrastRatio(light["--store-accent"], "#ffffff"));
    const dark = resolveStoreTheme(theme({ accent: "#ffd400" })).vars;
    expect(
      contrastRatio(dark["--store-accent-hover"], "#141413")
    ).toBeGreaterThan(contrastRatio(dark["--store-accent"], "#141413"));
  });

  test("falls back to Flik violet for a value that isn't a hex colour", () => {
    const { vars, adjustments } = resolveStoreTheme(
      theme({ accent: "red; --primary: red" })
    );
    expect(vars["--store-accent"]).toBe("#6d28d9");
    expect(adjustments[0]?.reason).toBe("invalid-colour");
    expect(describeAdjustments(adjustments)).toContain("Flik violet");
  });

  test("gives each base its own grounds", () => {
    for (const base of STORE_BASES) {
      const { vars } = resolveStoreTheme(theme({ base }));
      expect(vars["--store-bg"]).toBe(STORE_BASE_PALETTES[base].bg);
      expect(vars["--store-fg"]).toBe(STORE_BASE_PALETTES[base].fg);
    }
  });

  test("maps each corner style to its radii", () => {
    const radii = STORE_CORNERS.map((corners) => {
      const { vars } = resolveStoreTheme(theme({ corners }));
      return [vars["--store-radius"], vars["--store-radius-card"]];
    });
    expect(radii).toEqual([
      ["0px", "0px"],
      ["8px", "12px"],
      ["9999px", "24px"],
    ]);
  });

  test("button styles swap fill and outline", () => {
    const [filled, outline] = STORE_BUTTON_STYLES.map(
      (buttons) => resolveStoreTheme(theme({ buttons })).vars
    );
    expect(filled?.["--store-button"]).toBe(filled?.["--store-accent"]);
    expect(filled?.["--store-button-foreground"]).toBe(
      filled?.["--store-accent-foreground"]
    );
    expect(outline?.["--store-button"]).toBe("transparent");
    expect(outline?.["--store-button-foreground"]).toBe(
      outline?.["--store-link"]
    );
    expect(outline?.["--store-button-border"]).toBe(outline?.["--store-link"]);
  });

  test("every font pairing sets both families", () => {
    for (const fonts of STORE_FONT_PAIRINGS) {
      const { vars } = resolveStoreTheme(theme({ fonts }));
      expect(vars["--store-font-display"]).toContain("var(--font-");
      expect(vars["--store-font-body"]).toContain("var(--font-");
    }
  });

  test("fills in unknown values from the default", () => {
    expect(
      normalizeStoreTheme({
        base: "neon" as never,
        corners: undefined,
        fonts: "comic" as never,
        layout: "spiral" as never,
      })
    ).toEqual(DEFAULT_STORE_THEME);
    expect(normalizeStoreTheme(null)).toEqual(DEFAULT_STORE_THEME);
  });

  test("keeps a layout, and it never changes a colour", () => {
    for (const layout of STORE_LAYOUTS) {
      expect(normalizeStoreTheme({ layout }).layout).toBe(layout);
      expect(resolveStoreTheme({ layout }).vars).toEqual(
        resolveStoreTheme(DEFAULT_STORE_THEME).vars
      );
    }
  });

  test("is pure", () => {
    const input = theme({ accent: "#ff9f1c", base: "warm" });
    expect(resolveStoreTheme(input)).toEqual(resolveStoreTheme({ ...input }));
    expect(input.accent).toBe("#ff9f1c");
  });
});

describe("storeThemeCss", () => {
  test("scopes every variable under the store's attribute", () => {
    const css = storeThemeCss(DEFAULT_STORE_THEME, "ada-presets");
    expect(css.startsWith('[data-store-theme="ada-presets"] {')).toBe(true);
    expect(css).toContain("--store-accent: #6d28d9;");
    expect(css).not.toContain("--primary:");
  });

  test("cleans the scope so it can't break out of the selector", () => {
    expect(storeThemeScope('x"] body { color: red')).toBe(
      "x---body---color--red"
    );
    expect(storeThemeScope("")).toBe("default");
    expect(storeThemeCss(DEFAULT_STORE_THEME, '"]{}')).toContain(
      '[data-store-theme="----"]'
    );
  });
});
