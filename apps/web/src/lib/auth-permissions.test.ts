import { describe, expect, test } from "bun:test";
import { flikAuthRoles } from "./auth-permissions";

// These roles decide what the Better Auth admin API lets each role do.
// Staff help users; only super admins can change roles or act as someone else.
describe("Better Auth admin permissions", () => {
  test.each([
    ["set-role"],
    ["impersonate"],
    ["impersonate-admins"],
    ["delete"],
    ["set-password"],
    ["create"],
  ] as const)("staff cannot %s users", (action) => {
    expect(flikAuthRoles.staff.authorize({ user: [action] }).success).toBe(
      false
    );
  });

  test("staff can look up, update and ban users", () => {
    expect(
      flikAuthRoles.staff.authorize({ user: ["get", "list", "update", "ban"] })
        .success
    ).toBe(true);
  });

  test("regular users have no admin permissions", () => {
    expect(flikAuthRoles.user.authorize({ user: ["list"] }).success).toBe(
      false
    );
    expect(flikAuthRoles.user.authorize({ session: ["list"] }).success).toBe(
      false
    );
  });

  test("super admins can set roles and impersonate", () => {
    expect(
      flikAuthRoles.super_admin.authorize({
        user: ["set-role", "impersonate"],
      }).success
    ).toBe(true);
  });
});
