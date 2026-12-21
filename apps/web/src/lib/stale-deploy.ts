/**
 * Right after a deploy, a page from the new build can ask for a script the
 * edge hasn't served yet, or post to a server action the old build named
 * differently. Both clear on a fresh load, so the error pages reload once.
 */
const STALE_PATTERNS = [
  /loading (?:css )?chunk [\w./-]+ failed/iu,
  /failed to fetch dynamically imported module/iu,
  /error loading dynamically imported module/iu,
  /importing a module script failed/iu,
  /failed to find server action/iu,
];

/** How long one automatic reload holds off the next, so it can't loop. */
export const RELOAD_GUARD_MS = 60_000;
const RELOAD_KEY = "flik:stale-deploy-reload";

export function isStaleDeployError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }
  if (error.name === "ChunkLoadError") {
    return true;
  }
  return STALE_PATTERNS.some((pattern) => pattern.test(error.message));
}

interface ReloadStore {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
}

/** True when no automatic reload happened in the last minute. */
export function shouldReload(store: ReloadStore, now: number): boolean {
  const raw = store.getItem(RELOAD_KEY);
  const last = raw === null ? Number.NaN : Number(raw);
  return !(Number.isFinite(last) && now - last < RELOAD_GUARD_MS);
}

/**
 * Reloads the page once for an error from a deploy in progress. Returns
 * whether it did, so the caller shows its own message when it didn't.
 */
export function reloadForStaleDeploy(error: unknown): boolean {
  if (typeof window === "undefined" || !isStaleDeployError(error)) {
    return false;
  }
  try {
    const now = Date.now();
    if (!shouldReload(window.sessionStorage, now)) {
      return false;
    }
    window.sessionStorage.setItem(RELOAD_KEY, String(now));
  } catch {
    // Storage can be off in private windows; without the guard, don't loop.
    return false;
  }
  window.location.reload();
  return true;
}
