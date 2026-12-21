import { ConvexError } from "convex/values";

/**
 * Flik keeps live data and the demo in one Convex deployment. Every row in an
 * app table is either live (no `realm` field) or demo (`realm: "demo"`), and
 * the function wrappers in `./functions` only ever let a caller see and change
 * rows from their own realm.
 *
 * Which realm a caller is in comes from the server, never from the client:
 * demo sign-ins use an email at DEMO_EMAIL_DOMAIN, which nobody can sign up
 * with or change their email to. Everyone else, and every call with no
 * signed-in user (webhooks, crons, the public storefront), is live.
 */
export type Realm = "live" | "demo";

/** Reserved by RFC 2606, so mail to it can never be delivered. */
export const DEMO_EMAIL_DOMAIN = "flik-demo.invalid";

/** The one account the /demo page signs people in as. */
export const DEMO_VIEWER_EMAIL = `maya@${DEMO_EMAIL_DOMAIN}`;

/** Demo store and product links start with this, and live ones can't. */
export const DEMO_SLUG_PREFIX = "demo-";

export function isDemoEmail(email: string | null | undefined): boolean {
  return (
    typeof email === "string" &&
    email.trim().toLowerCase().endsWith(`@${DEMO_EMAIL_DOMAIN}`)
  );
}

export function realmForEmail(email: string | null | undefined): Realm {
  return isDemoEmail(email) ? "demo" : "live";
}

/** The value stored on a row for a realm: demo rows carry it, live rows don't. */
export function realmTag(realm: Realm): "demo" | undefined {
  return realm === "demo" ? "demo" : undefined;
}

export function inRealm(
  doc: { realm?: "demo" | undefined },
  realm: Realm
): boolean {
  return doc.realm === realmTag(realm);
}

export function isReservedSlug(slug: string): boolean {
  return slug.trim().toLowerCase().startsWith(DEMO_SLUG_PREFIX);
}

/** The error every switched-off demo action throws, shown to the person as is. */
export function demoOff(what: string): ConvexError<{
  code: "DEMO_READ_ONLY";
  message: string;
}> {
  return new ConvexError({
    code: "DEMO_READ_ONLY",
    message: `${what} is off in the demo.`,
  });
}

/**
 * Keeps demo and live links apart, so a slug lookup can never match a row in
 * the other realm: demo slugs always start with DEMO_SLUG_PREFIX and live
 * ones never may.
 */
export function slugForRealm(realm: Realm, slug: string): string {
  if (realm === "demo") {
    return isReservedSlug(slug) ? slug : `${DEMO_SLUG_PREFIX}${slug}`;
  }
  if (isReservedSlug(slug)) {
    throw new ConvexError({
      code: "SLUG_RESERVED",
      message: `Links can't start with "${DEMO_SLUG_PREFIX}". Pick another.`,
    });
  }
  return slug;
}
