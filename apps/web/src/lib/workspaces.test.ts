import { describe, expect, test } from "bun:test";
import {
  afterSignInPath,
  availableWorkspaces,
  currentEntry,
  resolveWorkspace,
  settingsBackLink,
  switcherEntries,
  workspaceForPath,
} from "./workspaces";

const buyer = {
  canAccessSeller: false,
  canAccessStaff: false,
  hasStore: false,
};
const seller = { canAccessSeller: true, canAccessStaff: false, hasStore: true };
const staff = { canAccessSeller: true, canAccessStaff: true, hasStore: true };

describe("availableWorkspaces", () => {
  test("everyone can buy", () => {
    expect(availableWorkspaces(buyer)).toEqual(["buy"]);
  });

  test("selling needs a store", () => {
    expect(availableWorkspaces({ ...seller, hasStore: false })).toEqual([
      "buy",
    ]);
    expect(availableWorkspaces(staff)).toEqual(["buy", "sell", "staff"]);
  });
});

describe("resolveWorkspace", () => {
  test("goes back to the last workspace", () => {
    expect(resolveWorkspace("buy", staff)).toBe("buy");
    expect(resolveWorkspace("sell", seller)).toBe("sell");
  });

  test("ignores a last workspace they can no longer open", () => {
    expect(resolveWorkspace("staff", seller)).toBe("sell");
    expect(resolveWorkspace("sell", buyer)).toBe("buy");
  });

  test("defaults to staff, then selling, then buying", () => {
    expect(resolveWorkspace(undefined, staff)).toBe("staff");
    expect(resolveWorkspace("junk", seller)).toBe("sell");
    expect(resolveWorkspace(undefined, buyer)).toBe("buy");
  });
});

describe("workspaceForPath", () => {
  test("reads the first segment", () => {
    expect(workspaceForPath("/sell/products")).toBe("sell");
    expect(workspaceForPath("/staff/admin/people")).toBe("staff");
    expect(workspaceForPath("/settings")).toBeNull();
    expect(workspaceForPath("/")).toBeNull();
  });
});

describe("afterSignInPath", () => {
  test("goes back to the page that asked for sign-in", () => {
    expect(afterSignInPath("/sell/products")).toBe("/sell/products");
    expect(afterSignInPath("/sell/products?status=draft#top")).toBe(
      "/sell/products?status=draft#top"
    );
  });

  test("never leaves the site", () => {
    expect(afterSignInPath("//evil.test/x")).toBe("/workspace");
    expect(afterSignInPath("/\\evil.test")).toBe("/workspace");
    expect(afterSignInPath("https://evil.test")).toBe("/workspace");
    expect(afterSignInPath("/\t/evil.test")).toBe("/workspace");
    expect(afterSignInPath("/\n/evil.test")).toBe("/workspace");
    expect(afterSignInPath("/%2F/evil.test")).toBe("/%2F/evil.test");
  });

  test("falls back to the workspace picker", () => {
    expect(afterSignInPath(null)).toBe("/workspace");
    expect(afterSignInPath("")).toBe("/workspace");
  });
});

describe("settingsBackLink", () => {
  test("leads back to the workspace used last", () => {
    expect(settingsBackLink("sell")).toEqual({
      href: "/sell",
      label: "Back to your store",
    });
    expect(settingsBackLink("staff").href).toBe("/staff");
  });

  test("falls back to the workspace picker without a known cookie", () => {
    expect(settingsBackLink(undefined).href).toBe("/workspace");
    expect(settingsBackLink("admin").href).toBe("/workspace");
  });
});

describe("switcherEntries", () => {
  const base = { canAccessSeller: true, hasStore: true };

  test("adds super admin after staff for super admins", () => {
    expect(
      switcherEntries({
        ...base,
        canAccessStaff: true,
        canAccessSuperAdmin: true,
      })
    ).toEqual(["buy", "sell", "staff", "admin"]);
  });

  test("leaves it out for staff", () => {
    expect(
      switcherEntries({
        ...base,
        canAccessStaff: true,
        canAccessSuperAdmin: false,
      })
    ).toEqual(["buy", "sell", "staff"]);
  });
});

describe("currentEntry", () => {
  test("admin pages count as super admin", () => {
    expect(currentEntry("staff", "/staff/admin")).toBe("admin");
    expect(currentEntry("staff", "/staff/admin/people")).toBe("admin");
  });

  test("other pages keep their workspace", () => {
    expect(currentEntry("staff", "/staff/users")).toBe("staff");
    expect(currentEntry("staff", "/staff/administer")).toBe("staff");
    expect(currentEntry("sell", "/sell")).toBe("sell");
    expect(currentEntry(null, "/settings")).toBeNull();
  });
});
