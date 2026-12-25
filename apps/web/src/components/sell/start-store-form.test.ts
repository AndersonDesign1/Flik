import { describe, expect, test } from "bun:test";
import { slugify } from "@/lib/slugify";
import { validateStore } from "./start-store-form";

describe("slugify", () => {
  test("turns a name into a web address", () => {
    expect(slugify("  Studio North! ")).toBe("studio-north");
    expect(slugify("A -- B")).toBe("a-b");
  });
});

describe("validateStore", () => {
  test("checks the link made from a short name", () => {
    const errors = validateStore({ description: "", name: "AB", slug: "" });
    expect(errors.name).toBeUndefined();
    expect(errors.slug).toBe("Store link must be at least 3 characters.");
  });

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
