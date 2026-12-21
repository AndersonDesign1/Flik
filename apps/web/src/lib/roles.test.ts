import { describe, expect, it } from "bun:test";
import { roleChoices } from "./roles";

describe("roleChoices", () => {
  it("offers nothing on your own row", () => {
    expect(
      roleChoices({
        targetId: "me",
        targetRole: "staff",
        viewerId: "me",
        viewerRole: "super_admin",
      })
    ).toEqual([]);
  });

  it("lets staff move people between user and staff only", () => {
    expect(
      roleChoices({
        targetId: "a",
        targetRole: "user",
        viewerId: "me",
        viewerRole: "staff",
      })
    ).toEqual(["staff"]);
  });

  it("keeps staff away from super admins", () => {
    expect(
      roleChoices({
        targetId: "a",
        targetRole: "super_admin",
        viewerId: "me",
        viewerRole: "staff",
      })
    ).toEqual([]);
  });

  it("gives super admins every other role", () => {
    expect(
      roleChoices({
        targetId: "a",
        targetRole: "staff",
        viewerId: "me",
        viewerRole: "super_admin",
      })
    ).toEqual(["user", "super_admin"]);
  });

  it("offers nothing before the viewer's role is known", () => {
    expect(roleChoices({ targetId: "a", targetRole: "user" })).toEqual([]);
  });
});
