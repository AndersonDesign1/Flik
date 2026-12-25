const KEY = "flik:claimed-name";

/** Remembers the store name typed on the home page until the store is opened. */
export function rememberClaimedName(name: string) {
  try {
    localStorage.setItem(KEY, name);
  } catch {
    // Storage can be blocked. The name is typed again in the store form then.
  }
}

export function readClaimedName() {
  try {
    return localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
}

export function forgetClaimedName() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing was stored.
  }
}
