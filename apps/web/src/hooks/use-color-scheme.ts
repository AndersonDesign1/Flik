"use client";

import {
  useCallback,
  useLayoutEffect,
  useState,
  useSyncExternalStore,
} from "react";

export type ColorScheme = "system" | "light" | "dark";

const QUERY = "(prefers-color-scheme: dark)";
const SCHEMES: readonly ColorScheme[] = ["system", "light", "dark"];

function subscribe(onChange: () => void) {
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

/** Whether the device is in dark mode right now; false while rendering on the server. */
function useDeviceDark() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false
  );
}

function readStored(key: string): ColorScheme {
  try {
    const stored = window.localStorage.getItem(key);
    return SCHEMES.includes(stored as ColorScheme)
      ? (stored as ColorScheme)
      : "system";
  } catch {
    return "system";
  }
}

/**
 * A light, dark or system choice. System, the default for anyone who hasn't
 * picked, follows the device and changes with it live. A pick of Light or
 * Dark is kept in localStorage under `storageKey`.
 */
export function useColorScheme(storageKey: string) {
  const [scheme, setSchemeState] = useState<ColorScheme>("system");
  const deviceDark = useDeviceDark();

  // Before paint, so a saved pick never shows the default first.
  useLayoutEffect(() => {
    setSchemeState(readStored(storageKey));
  }, [storageKey]);

  const setScheme = useCallback(
    (next: ColorScheme) => {
      setSchemeState(next);
      try {
        if (next === "system") {
          window.localStorage.removeItem(storageKey);
        } else {
          window.localStorage.setItem(storageKey, next);
        }
      } catch {
        // Private windows can refuse storage; the choice still holds for this visit.
      }
    },
    [storageKey]
  );

  const systemScheme = deviceDark ? "dark" : "light";
  const resolved: "light" | "dark" =
    scheme === "system" ? systemScheme : scheme;

  return { resolved, scheme, setScheme };
}
