import { beforeEach, describe, expect, test } from "bun:test";
import type { TestBackend } from "./harness.utils";
import { api, createTestBackend, createUser, signInAs } from "./harness.utils";

let t: TestBackend;

beforeEach(() => {
  t = createTestBackend();
});

describe("getWorkspaceAccess", () => {
  test("signed-out visitors are rejected", async () => {
    signInAs(null);
    // getAuthUser throws when nobody is signed in, like the real component.
    await expect(
      t.query(api.platform.getWorkspaceAccess, {})
    ).rejects.toThrow();
  });

  test.each([
    ["a buyer", { userType: "buyer" as const }, ["buyer"]],
    ["a seller", { userType: "seller" as const }, ["buyer", "seller"]],
    [
      "staff who also sell",
      { userType: "both" as const, role: "staff" as const },
      ["buyer", "seller", "staff"],
    ],
    [
      "a super admin",
      { role: "super_admin" as const },
      ["buyer", "staff", "super_admin"],
    ],
  ])("%s sees the right workspaces", async (_label, options, expected) => {
    signInAs(await createUser(t, options));
    const access = await t.query(api.platform.getWorkspaceAccess, {});
    expect(access?.availableWorkspaces).toEqual(expected);
  });

  test("a user with no profile yet is a buyer who hasn't onboarded", async () => {
    signInAs(await createUser(t, { profile: false }));
    const access = await t.query(api.platform.getWorkspaceAccess, {});
    expect(access).toMatchObject({
      availableWorkspaces: ["buyer"],
      onboardingCompleted: false,
      role: "user",
      hasStore: false,
    });
  });
});

const superAdminQueries = [
  ["getSuperAdminOverview", api.platform.getSuperAdminOverview],
  ["listAdminRoster", api.platform.listAdminRoster],
  ["getSuperAdminPeopleDirectory", api.platform.getSuperAdminPeopleDirectory],
] as const;

const operatorQueries = [
  ["getStaffOverview", api.platform.getStaffOverview],
  ["listStaffProducts", api.platform.listStaffProducts],
  ["listSellerPerformance", api.platform.listSellerPerformance],
] as const;

async function errorCode(promise: Promise<unknown>) {
  try {
    await promise;
    return "OK";
  } catch (error) {
    return (error as { data?: { code?: string } }).data?.code ?? "ERROR";
  }
}

describe("admin data is locked to the right roles", () => {
  test.each(superAdminQueries)("%s: super admin only", async (_name, query) => {
    signInAs(await createUser(t, { userType: "seller" }));
    expect(await errorCode(t.query(query, {}))).toBe("FORBIDDEN");

    signInAs(await createUser(t, { role: "staff" }));
    expect(await errorCode(t.query(query, {}))).toBe("FORBIDDEN");

    signInAs(await createUser(t, { role: "super_admin" }));
    expect(await errorCode(t.query(query, {}))).toBe("OK");
  });

  test.each(operatorQueries)(
    "%s: staff and super admins only",
    async (_name, query) => {
      signInAs(await createUser(t, { userType: "both" }));
      expect(await errorCode(t.query(query, {}))).toBe("FORBIDDEN");

      signInAs(await createUser(t, { role: "staff" }));
      expect(await errorCode(t.query(query, {}))).toBe("OK");

      signInAs(await createUser(t, { role: "super_admin" }));
      expect(await errorCode(t.query(query, {}))).toBe("OK");
    }
  );
});
