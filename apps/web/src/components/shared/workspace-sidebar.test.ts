import { describe, expect, test } from "bun:test";
import { activeHrefFor } from "./workspace-sidebar";

const hrefs = [
  "/sell",
  "/sell/products",
  "/staff/admin",
  "/staff/admin/people",
];

describe("activeHrefFor", () => {
  test("lights the exact page", () => {
    expect(activeHrefFor("/sell", hrefs)).toBe("/sell");
  });

  test("lights the closest parent for pages under it", () => {
    expect(activeHrefFor("/sell/products/abc/edit", hrefs)).toBe(
      "/sell/products"
    );
    expect(activeHrefFor("/staff/admin/people", hrefs)).toBe(
      "/staff/admin/people"
    );
  });

  test("ignores look-alike prefixes and other areas", () => {
    expect(activeHrefFor("/selling", hrefs)).toBeNull();
    expect(activeHrefFor("/buy", hrefs)).toBeNull();
  });
});
