import type { CSSProperties, ReactNode } from "react";
import { STORE_FONT_CLASSES } from "@/components/storefront/store-fonts";
import type { StoreTheme } from "@/lib/store-theme/theme";
import { resolveStoreTheme, storeThemeScope } from "@/lib/store-theme/theme";
import { cn } from "@/lib/utils";

interface StoreThemeProviderProps {
  children: ReactNode;
  /** Layout classes for the wrapper. Without them it takes no box. */
  className?: string;
  /** The store's id or slug, written to `data-store-theme`. */
  scope?: string;
  /** A saved theme. Missing or unknown values fall back to Flik's default. */
  theme?: Partial<StoreTheme> | null;
}

/**
 * Scopes a store's theme to its pages. It sets `--store-*` variables on one
 * wrapper, so the store colour, radius and font utilities inside it follow
 * the creator's choices. Flik's own tokens
 * are never touched, so the app around the store stays the same.
 */
export function StoreThemeProvider({
  children,
  className,
  scope = "default",
  theme,
}: StoreThemeProviderProps) {
  const { theme: resolved, vars } = resolveStoreTheme(theme);
  return (
    <div
      className={cn(
        STORE_FONT_CLASSES[resolved.fonts],
        className ?? "contents"
      )}
      data-store-base={resolved.base}
      data-store-fonts={resolved.fonts}
      data-store-theme={storeThemeScope(scope)}
      style={vars as CSSProperties}
    >
      {children}
    </div>
  );
}
