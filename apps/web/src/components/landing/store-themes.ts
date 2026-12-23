import type { StoreTheme } from "@/lib/store-theme/theme";

/**
 * Four looks for the sample store, all from the theme settings every creator
 * has. The first is Flik's own, so the next ones can leave it behind.
 */
export const STORE_LOOKS = [
  {
    accent: "#6d28d9",
    base: "light",
    corners: "round",
    fonts: "flik",
    name: "Violet",
  },
  {
    accent: "#b23f0c",
    base: "warm",
    corners: "soft",
    fonts: "editorial",
    name: "Sunday",
  },
  {
    accent: "#1f6b45",
    base: "light",
    corners: "round",
    fonts: "friendly",
    name: "Garden",
  },
  {
    accent: "#ffd34d",
    base: "dark",
    corners: "sharp",
    fonts: "technical",
    name: "Midnight",
  },
] as const satisfies readonly (Partial<StoreTheme> & { name: string })[];

export type StoreLook = (typeof STORE_LOOKS)[number];
export type StoreLookName = StoreLook["name"];
