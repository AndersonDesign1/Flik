/**
 * An anonymous visit: a random id kept in this browser until half an hour
 * goes by without it. It says someone is here, never who.
 */
export interface Visit {
  id: string;
  seenAt: number;
  /** The site they came from, "flik" or "direct". */
  source: string;
}

export type Place =
  | { kind: "store"; slug: string }
  | { kind: "product"; slugOrId: string }
  | { kind: "cart" }
  | { kind: "checkout" };

export const VISIT_KEY = "flik:visit";
const AWAY_MS = 30 * 60_000;
const WWW = /^www\./u;

/** Null for an address someone mistyped, like one ending in "%". */
function decoded(name: string) {
  try {
    return decodeURIComponent(name);
  } catch {
    return null;
  }
}

/** The part of a store a page belongs to, or null for Flik's own pages. */
export function placeFor(pathname: string): Place | null {
  if (pathname === "/cart" || pathname === "/checkout") {
    return { kind: pathname === "/cart" ? "cart" : "checkout" };
  }
  const [, area, name, rest] = pathname.split("/");
  if (!name || rest || (area !== "store" && area !== "products")) {
    return null;
  }
  const value = decoded(name);
  if (value === null) {
    return null;
  }
  return area === "store"
    ? { kind: "store", slug: value }
    : { kind: "product", slugOrId: value };
}

/** Only the site's name is kept, never the page or the search behind it. */
export function sourceFor(referrer: string, host: string, inStore: boolean) {
  try {
    const from = new URL(referrer).host.toLowerCase();
    if (from && from !== host) {
      return from.replace(WWW, "");
    }
  } catch {
    // No referrer, or one that isn't a link.
  }
  return inStore ? "direct" : "flik";
}

/** The visit this browser is on, carried on if it was here recently. */
export function continueVisit(
  saved: string | null,
  now: number,
  start: () => Pick<Visit, "id" | "source">
): Visit {
  try {
    const visit = JSON.parse(saved ?? "null") as Partial<Visit> | null;
    if (
      typeof visit?.id === "string" &&
      typeof visit.source === "string" &&
      typeof visit.seenAt === "number" &&
      now - visit.seenAt < AWAY_MS
    ) {
      return { id: visit.id, seenAt: now, source: visit.source };
    }
  } catch {
    // Someone changed it by hand; start again.
  }
  return { ...start(), seenAt: now };
}
