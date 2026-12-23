import type {
  StoreCorners,
  StoreFontPairing,
  StoreTheme,
} from "@/lib/store-theme/theme";

/** Example looks for the sample store: a real base plus an accent colour. */
export const STORE_LOOKS = [
  { accent: "#6d28d9", base: "light", name: "Violet" },
  { accent: "#ffd34d", base: "dark", name: "Midnight" },
  { accent: "#b23f0c", base: "warm", name: "Sunday" },
  { accent: "#1f6b45", base: "light", name: "Garden" },
] as const satisfies readonly (Pick<StoreTheme, "accent" | "base"> & {
  name: string;
})[];

export type StoreLookName = (typeof STORE_LOOKS)[number]["name"];

export interface StoreChoice {
  corners: StoreCorners;
  fonts: StoreFontPairing;
  look: StoreLookName;
}

export const FIRST_CHOICE: StoreChoice = {
  corners: "round",
  fonts: "flik",
  look: "Sunday",
};

export function themeFor({
  corners,
  fonts,
  look,
}: StoreChoice): Partial<StoreTheme> {
  const found = STORE_LOOKS.find((item) => item.name === look);
  return { accent: found?.accent, base: found?.base, corners, fonts };
}
