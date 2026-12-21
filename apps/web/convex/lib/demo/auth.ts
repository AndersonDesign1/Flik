/**
 * Better Auth's side of the demo fence (the Convex side is lib/functions.ts).
 *
 * - `/demo/sign-in` signs anyone into the one demo account, with no password.
 *   The account only ever sees demo rows, so there is nothing to protect.
 * - Nobody can sign up with, or change their email to, the demo domain, so a
 *   real person can't end up in the demo realm or the other way round.
 * - A demo session can't use account tools: no admin endpoints over real
 *   accounts, no password, email, two-factor or delete changes, and no codes
 *   sent by email.
 */
import type { BetterAuthPlugin } from "better-auth";
import {
  APIError,
  createAuthEndpoint,
  createAuthMiddleware,
  getSessionFromCtx,
} from "better-auth/api";
import { setSessionCookie } from "better-auth/cookies";
import { DEMO_VIEWER_EMAIL, isDemoEmail } from "../realm";

/** Requests that may not name a demo email, whoever sends them. */
const NO_DEMO_EMAIL_PATHS = [
  "/sign-up",
  "/sign-in/email",
  "/change-email",
  "/email-otp",
  "/forget-password",
  "/request-password-reset",
  "/admin/create-user",
];

/** Account tools a demo session can't use. */
const DEMO_SESSION_BLOCKED_PATHS = [
  "/admin",
  "/change-email",
  "/change-password",
  "/set-password",
  "/update-user",
  "/delete-user",
  "/two-factor",
  "/email-otp",
  "/link-social",
  "/unlink-account",
  "/revoke-other-sessions",
];

const OFF_IN_DEMO = "This is off in the demo.";

function startsWithAny(path: string, prefixes: string[]) {
  return prefixes.some((prefix) => path.startsWith(prefix));
}

function emailsIn(body: unknown): string[] {
  if (typeof body !== "object" || body === null) {
    return [];
  }
  const record = body as Record<string, unknown>;
  return [record.email, record.newEmail].filter(
    (value): value is string => typeof value === "string"
  );
}

export const demoGuard = createAuthMiddleware(async (ctx) => {
  const path = ctx.path ?? "";
  if (
    startsWithAny(path, NO_DEMO_EMAIL_PATHS) &&
    emailsIn(ctx.body).some(isDemoEmail)
  ) {
    throw new APIError("FORBIDDEN", { message: OFF_IN_DEMO });
  }
  if (startsWithAny(path, DEMO_SESSION_BLOCKED_PATHS)) {
    const session = await getSessionFromCtx(ctx);
    if (session && isDemoEmail(session.user.email)) {
      throw new APIError("FORBIDDEN", { message: OFF_IN_DEMO });
    }
  }
});

export function demoSignIn() {
  return {
    id: "flik-demo",
    endpoints: {
      demoSignIn: createAuthEndpoint(
        "/demo/sign-in",
        { method: "POST" },
        async (ctx) => {
          const found =
            await ctx.context.internalAdapter.findUserByEmail(
              DEMO_VIEWER_EMAIL
            );
          if (!found) {
            throw new APIError("NOT_FOUND", {
              message: "The demo isn't set up yet.",
            });
          }
          // A browser-session cookie: closing the browser leaves the demo.
          const session = await ctx.context.internalAdapter.createSession(
            found.user.id,
            true
          );
          await setSessionCookie(ctx, { session, user: found.user }, true);
          return ctx.json({ ok: true });
        }
      ),
    },
  } satisfies BetterAuthPlugin;
}

/** Keeps real accounts out of the demo domain at the database layer too. */
export const demoDatabaseHooks = {
  user: {
    create: {
      before: async (user: { email?: string | null }) =>
        isDemoEmail(user.email) ? false : undefined,
    },
    update: {
      before: async (data: { email?: string | null }) =>
        isDemoEmail(data.email) ? false : undefined,
    },
  },
};
