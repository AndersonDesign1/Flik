import { convexBetterAuthNextJs } from "@convex-dev/better-auth/nextjs";
import { fetchQuery } from "convex/nextjs";
import type { FunctionReference, FunctionReturnType } from "convex/server";

const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;
const convexSiteUrl = process.env.NEXT_PUBLIC_CONVEX_SITE_URL;

if (!(convexUrl && convexSiteUrl)) {
  throw new Error(
    "Missing required environment variables: NEXT_PUBLIC_CONVEX_URL or NEXT_PUBLIC_CONVEX_SITE_URL"
  );
}

export const {
  handler,
  preloadAuthQuery,
  isAuthenticated,
  getToken,
  fetchAuthQuery,
  fetchAuthMutation,
  fetchAuthAction,
} = convexBetterAuthNextJs({
  convexUrl,
  convexSiteUrl,
});

/**
 * Runs a public query as the visitor. Signed-in visitors send their token, so
 * someone in the demo sees the demo's stores and products; everyone else
 * skips the token round trip and sees live ones.
 */
export async function fetchPublicQuery<
  Query extends FunctionReference<"query">,
>(query: Query, args: Query["_args"]): Promise<FunctionReturnType<Query>> {
  const { cookies } = await import("next/headers");
  const signedIn = (await cookies())
    .getAll()
    .some((cookie) => cookie.name.includes("session_token"));
  return signedIn
    ? await fetchAuthQuery(query, args)
    : await fetchQuery(query, args);
}
