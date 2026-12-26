import { describe, expect, test } from "bun:test";
import { NextRequest } from "next/server";
import { movedPath, proxy } from "./proxy";

const BASE = "https://flik.test";

function run(
  path: string,
  { signedIn = false, workspace = "", prefetch = false } = {}
) {
  const headers = new Headers();
  if (prefetch) {
    headers.set("next-router-prefetch", "1");
  }
  const cookies: string[] = [];
  if (signedIn) {
    cookies.push("better-auth.session_token=abc.def");
  }
  if (workspace) {
    cookies.push(`flik_workspace=${workspace}`);
  }
  if (cookies.length > 0) {
    headers.set("cookie", cookies.join("; "));
  }
  return proxy(new NextRequest(`${BASE}${path}`, { headers }));
}

function redirectTarget(response: Response) {
  const location = response.headers.get("location");
  return location ? new URL(location) : null;
}

describe("proxy", () => {
  test.each([
    "/sell",
    "/sell/products",
    "/buy",
    "/staff",
    "/staff/admin",
    "/settings",
    "/workspace",
    "/onboarding",
  ])("sends signed-out visitors from %s to login and back again", (path) => {
    const target = redirectTarget(run(path));
    expect(target?.pathname).toBe("/login");
    expect(target?.searchParams.get("redirect")).toBe(path);
  });

  test("lets signed-in visitors through to protected pages", () => {
    const response = run("/sell", { signedIn: true });
    expect(redirectTarget(response)).toBeNull();
  });

  test.each(["/", "/pricing", "/p/flik-qa-store", "/store/sellers-shop"])(
    "leaves public page %s alone",
    (path) => {
      expect(redirectTarget(run(path))).toBeNull();
    }
  );

  test("remembers the workspace a signed-in visitor opens", () => {
    const response = run("/staff/users", { signedIn: true });
    expect(response.cookies.get("flik_workspace")?.value).toBe("staff");
  });

  test("leaves the cookie alone when it already matches, and on settings", () => {
    expect(
      run("/buy", { signedIn: true, workspace: "buy" }).cookies.get(
        "flik_workspace"
      )
    ).toBeUndefined();
    expect(
      run("/settings", { signedIn: true }).cookies.get("flik_workspace")
    ).toBeUndefined();
  });

  test("ignores link prefetches when remembering the workspace", () => {
    const response = run("/sell", { signedIn: true, prefetch: true });
    expect(response.cookies.get("flik_workspace")).toBeUndefined();
  });

  test("moves old URLs permanently and keeps the query", () => {
    const response = run("/dashboard/products?status=draft", {
      signedIn: true,
    });
    expect(response.status).toBe(308);
    const target = redirectTarget(response);
    expect(target?.pathname).toBe("/sell/products");
    expect(target?.searchParams.get("status")).toBe("draft");
  });
});

describe("movedPath", () => {
  test.each([
    ["/dashboard", "/sell"],
    ["/dashboard/products/abc/edit", "/sell/products/abc/edit"],
    ["/dashboard/settings", "/sell/settings"],
    ["/dashboard/profile", "/settings"],
    ["/dashboard/notifications", "/settings/notifications"],
    ["/dashboard/billing", "/settings/billing"],
    ["/account", "/buy"],
    ["/account/library", "/buy/library"],
    ["/account/start-selling", "/sell/start"],
    ["/account/settings", "/settings"],
    ["/super-admin", "/staff/admin"],
    ["/super-admin/people", "/staff/admin/people"],
    ["/admin", "/staff"],
    ["/admin/users", "/staff/users"],
    ["/admin/products", "/staff/products"],
    ["/admin/unknown", "/staff"],
    ["/account/wishlist", "/buy"],
    ["/buy/wishlist", "/buy"],
    ["/buy/discover", "/"],
  ])("moves %s to %s", (from, to) => {
    expect(movedPath(from)).toBe(to);
  });

  test.each(["/", "/sell", "/accounts-help", "/dashboards"])(
    "leaves %s where it is",
    (path) => {
      expect(movedPath(path)).toBeNull();
    }
  );
});

describe("the starting currency", () => {
  const visit = (country: string, cookie?: string) => {
    const headers = new Headers({ "cf-ipcountry": country });
    if (cookie) {
      headers.set("cookie", `flik_currency=${cookie}`);
    }
    return proxy(
      new NextRequest(`${BASE}/products/planner`, { headers })
    ).cookies.get("flik_currency")?.value;
  };

  test("is naira for a visitor from Nigeria", () => {
    expect(visit("NG")).toBe("NGN");
    expect(visit("KE")).toBe("KES");
  });

  test("stays dollars anywhere else, with no cookie", () => {
    expect(visit("US")).toBeUndefined();
  });

  test("never replaces the currency someone picked", () => {
    expect(visit("NG", "USD")).toBeUndefined();
  });
});
