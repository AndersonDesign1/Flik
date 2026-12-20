import {
  Fraunces,
  Inter,
  JetBrains_Mono,
  Nunito,
  Playfair_Display,
  Source_Sans_3,
} from "next/font/google";
import type { StoreFontPairing } from "@/lib/store-theme/theme";

// Fonts a creator can pick for their store. Flik's own pairing (Bricolage
// Grotesque and Geist) is already loaded by the root layout. The rest are
// not preloaded, so a store only downloads the pairing it uses.

const fraunces = Fraunces({
  variable: "--font-store-fraunces",
  subsets: ["latin"],
  axes: ["opsz"],
  preload: false,
});

const inter = Inter({
  variable: "--font-store-inter",
  subsets: ["latin"],
  preload: false,
});

const playfair = Playfair_Display({
  variable: "--font-store-playfair",
  subsets: ["latin"],
  preload: false,
});

const sourceSans = Source_Sans_3({
  variable: "--font-store-source-sans",
  subsets: ["latin"],
  preload: false,
});

const nunito = Nunito({
  variable: "--font-store-nunito",
  subsets: ["latin"],
  preload: false,
});

const jetbrains = JetBrains_Mono({
  variable: "--font-store-jetbrains",
  subsets: ["latin"],
  preload: false,
});

/** The next/font classes that define each pairing's font variables. */
export const STORE_FONT_CLASSES: Record<StoreFontPairing, string[]> = {
  flik: [],
  editorial: [fraunces.variable, inter.variable],
  classic: [playfair.variable, sourceSans.variable],
  friendly: [nunito.variable],
  technical: [jetbrains.variable, inter.variable],
};
