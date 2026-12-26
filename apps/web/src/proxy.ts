import { getSessionCookie } from "better-auth/cookies";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import {
  COUNTRY_HEADER,
  CURRENCY_COOKIE,
  currencyForCountry,
} from "@/lib/currency";
import { WORKSPACE_COOKIE, workspaceForPath } from "@/lib/workspaces";
import { isCurrency } from "../convex/lib/fees";

/** Old admin pages that have a staff page of their own. */
const ADMIN_PAGES: Record<string, string> = {
  products: "/staff/products",
  sellers: "/staff/sellers",
  users: "/staff/users",
};

/** Seller pages that were really account settings. */
const DASHBOARD_TO_SETTINGS: Record<string, string> = {
  "/dashboard/billing": "/settings/billing",
  "/dashboard/notifications": "/settings/notifications",
  "/dashboard/profile": "/settings",
};

function under(pathname: string, base: string) {
  return pathname === base || pathname.startsWith(`${base}/`);
}

/** Where a URL from before the workspace routes lives now, if it moved. */
export function movedPath(pathname: string): string | null {
  // Pages that showed sample data and were removed.
  if (pathname === "/buy/discover" || pathname === "/account/discover") {
    return "/";
  }
  if (pathname === "/buy/wishlist" || pathname === "/account/wishlist") {
    return "/buy";
  }
  if (under(pathname, "/admin")) {
    const [page] = pathname.split("/").slice(2);
    return (page && ADMIN_PAGES[page]) || "/staff";
  }
  if (under(pathname, "/super-admin")) {
    return `/staff/admin${pathname.slice("/super-admin".length)}`;
  }
  if (under(pathname, "/dashboard")) {
    return (
      DASHBOARD_TO_SETTINGS[pathname] ??
      `/sell${pathname.slice("/dashboard".length)}`
    );
  }
  if (under(pathname, "/account")) {
    if (under(pathname, "/account/settings")) {
      return "/settings";
    }
    if (pathname === "/account/start-selling") {
      return "/sell/start";
    }
    return `/buy${pathname.slice("/account".length)}`;
  }
  return null;
}

/** Link prefetches aren't visits, so they mustn't change the last workspace. */
function isPrefetch(request: NextRequest) {
  return (
    request.headers.has("next-router-prefetch") ||
    request.headers.get("purpose") === "prefetch" ||
    request.headers.get("sec-purpose")?.includes("prefetch") === true
  );
}

/**
 * Visitors start in their country's currency. A cookie carries that to the browser,
 * so the pages with prices can stay static. It lasts until the browser closes,
 * and a currency someone picked is never touched.
 */
function withCurrency(request: NextRequest) {
  const response = NextResponse.next();
  const currency = currencyForCountry(request.headers.get(COUNTRY_HEADER));
  if (
    currency !== "USD" &&
    !isCurrency(request.cookies.get(CURRENCY_COOKIE)?.value)
  ) {
    response.cookies.set(CURRENCY_COOKIE, currency, {
      path: "/",
      sameSite: "lax",
    });
  }
  return response;
}

const PROTECTED = [
  "/buy",
  "/sell",
  "/staff",
  "/settings",
  "/workspace",
  "/onboarding",
];

/**
 * Next.js 16 proxy: moves old URLs, sends signed-out visitors to login,
 * remembers the last workspace and starts visitors in their country's
 * currency. This only checks that a session cookie exists; layouts check the session and role against the database.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const moved = movedPath(pathname);
  if (moved) {
    const url = request.nextUrl.clone();
    url.pathname = moved;
    return NextResponse.redirect(url, 308);
  }

  if (!PROTECTED.some((route) => under(pathname, route))) {
    return withCurrency(request);
  }

  if (!getSessionCookie(request)) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  const response = NextResponse.next();
  const workspace = workspaceForPath(pathname);
  if (
    workspace &&
    !isPrefetch(request) &&
    request.cookies.get(WORKSPACE_COOKIE)?.value !== workspace
  ) {
    response.cookies.set(WORKSPACE_COOKIE, workspace, {
      httpOnly: true,
      maxAge: 60 * 60 * 24 * 365,
      path: "/",
      sameSite: "lax",
    });
  }
  return response;
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/super-admin/:path*",
    "/dashboard/:path*",
    "/account/:path*",
    "/buy/:path*",
    "/sell/:path*",
    "/staff/:path*",
    "/settings/:path*",
    "/workspace",
    "/onboarding",
    // Pages with prices.
    "/search",
    "/categories/:path*",
    "/products/:path*",
    "/store/:path*",
    "/cart",
    "/checkout",
  ],
};
