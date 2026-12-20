import { describe, expect, test } from "bun:test";
import {
  createStoreSchema,
  inviteToRoleSchema,
  updateProfileSchema,
  updateStoreSchema,
} from "./validation";

describe("inviteToRoleSchema", () => {
  test("lowercases the email", () => {
    const parsed = inviteToRoleSchema.parse({
      email: "Person@Example.COM",
      role: "staff",
    });
    expect(parsed.email).toBe("person@example.com");
  });
  test("rejects an invalid email", () => {
    expect(() =>
      inviteToRoleSchema.parse({ email: "not-an-email", role: "staff" })
    ).toThrow();
  });
  test("rejects a role outside the allowed set", () => {
    expect(() =>
      inviteToRoleSchema.parse({ email: "a@b.com", role: "super_user" })
    ).toThrow();
  });
});

describe("updateProfileSchema", () => {
  test("accepts an empty object (all fields optional)", () => {
    expect(() => updateProfileSchema.parse({})).not.toThrow();
  });
  test("rejects a first name over 100 chars", () => {
    expect(() =>
      updateProfileSchema.parse({ firstName: "a".repeat(101) })
    ).toThrow();
  });
  test("rejects more than 10 offer types", () => {
    const tenOfferTypes = new Array(10).fill("x");
    // Boundary control: exactly 10 is allowed, so a failure on 11 proves the
    // length rule rather than some other constraint on the "x" value.
    expect(() =>
      updateProfileSchema.parse({ offerTypes: tenOfferTypes })
    ).not.toThrow();
    expect(() =>
      updateProfileSchema.parse({ offerTypes: [...tenOfferTypes, "x"] })
    ).toThrow();
  });
});

describe("createStoreSchema", () => {
  test("requires a name of at least 2 characters", () => {
    expect(() => createStoreSchema.parse({ name: "a" })).toThrow();
    expect(() => createStoreSchema.parse({ name: "Ok" })).not.toThrow();
  });
});

describe("updateStoreSchema", () => {
  test("trims the name and keeps an empty description", () => {
    const parsed = updateStoreSchema.parse({
      name: "  Andy Shop  ",
      description: "",
    });
    expect(parsed).toEqual({ name: "Andy Shop", description: "" });
  });
  test("drops a slug, which Settings can't change", () => {
    const parsed = updateStoreSchema.parse({ name: "Shop", slug: "other" });
    expect(parsed).toEqual({ name: "Shop" });
  });
  test("rejects a description over 280 characters", () => {
    expect(() =>
      updateStoreSchema.parse({ name: "Shop", description: "x".repeat(281) })
    ).toThrow();
  });
});
