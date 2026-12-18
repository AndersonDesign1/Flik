import { describe, expect, test } from "bun:test";
import { NextRequest } from "next/server";
import { proxy } from "./proxy";

const BASE = "https://flik.test";

function run(path: string, { signedIn = false } = {}) {
  const headers = new Headers();
  if (signedIn) {
    headers.set("cookie", "better-auth.session_token=abc.def");
  }
  return proxy(new NextRequest(`${BASE}${path}`, { headers }));
}

function redirectTarget(response: Response) {
  const location = response.headers.get("location");
  return location ? new URL(location) : null;
}

describe("proxy", () => {
  test.each([
    "/dashboard",
    "/dashboard/products",
    "/account",
    "/staff",
    "/onboarding",
  ])("sends signed-out visitors from %s to login and back again", (path) => {
    const target = redirectTarget(run(path));
    expect(target?.pathname).toBe("/login");
    expect(target?.searchParams.get("redirect")).toBe(path);
  });

  test("lets signed-in visitors through to protected pages", () => {
    const response = run("/dashboard", { signedIn: true });
    expect(redirectTarget(response)).toBeNull();
  });

  test.each(["/", "/pricing", "/p/flik-qa-store"])(
    "leaves public page %s alone",
    (path) => {
      expect(redirectTarget(run(path))).toBeNull();
    }
  );

  test.each([
    ["/admin", "/staff"],
    ["/admin/users", "/staff/users"],
    ["/admin/products", "/staff/products"],
    ["/admin/unknown", "/staff"],
  ])("moves the old %s URL to %s", (from, to) => {
    expect(redirectTarget(run(from, { signedIn: true }))?.pathname).toBe(to);
  });
});
