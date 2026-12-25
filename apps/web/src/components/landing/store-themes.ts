import type { StoreTheme } from "@/lib/store-theme/theme";

/**
 * Four looks for the sample store, each with a layout of its own. The first is
 * Flik's, so the next ones can leave it behind.
 */
export const STORE_LOOKS = [
  {
    accent: "#6d28d9",
    base: "light",
    corners: "round",
    fonts: "flik",
    layout: "shelf",
    name: "Violet",
  },
  {
    accent: "#b23f0c",
    base: "warm",
    corners: "soft",
    fonts: "editorial",
    layout: "magazine",
    name: "Sunday",
  },
  {
    accent: "#1f6b45",
    base: "light",
    corners: "round",
    fonts: "friendly",
    layout: "tabletop",
    name: "Garden",
  },
  {
    accent: "#ffd34d",
    base: "dark",
    corners: "sharp",
    fonts: "technical",
    layout: "index",
    name: "Midnight",
  },
] as const satisfies readonly (Partial<StoreTheme> & { name: string })[];

export type StoreLook = (typeof STORE_LOOKS)[number];
export type StoreLookName = StoreLook["name"];
