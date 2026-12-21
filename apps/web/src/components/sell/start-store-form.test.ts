import { describe, expect, test } from "bun:test";
import { slugify, validateStore } from "./start-store-form";

describe("slugify", () => {
  test("turns a name into a web address", () => {
    expect(slugify("  Studio North! ")).toBe("studio-north");
    expect(slugify("A -- B")).toBe("a-b");
  });
});

describe("validateStore", () => {
  const ok = { description: "", name: "Studio North", slug: "" };

  test("accepts a plain store", () => {
    expect(validateStore(ok)).toEqual({});
  });

  test("names the field that's wrong", () => {
    expect(validateStore({ ...ok, name: "A" }).name).toBeDefined();
    expect(validateStore({ ...ok, slug: "ab" }).slug).toBeDefined();
    expect(
      validateStore({ ...ok, description: "x".repeat(281) }).description
    ).toBeDefined();
  });
});
