import { describe, expect, test } from "bun:test";
import { continueVisit, placeFor, sourceFor } from "./visit";

describe("placeFor", () => {
  test("knows a store, a product, the bag and the checkout", () => {
    expect(placeFor("/store/adas-presets")).toEqual({
      kind: "store",
      slug: "adas-presets",
    });
    expect(placeFor("/products/lo-fi%20pack")).toEqual({
      kind: "product",
      slugOrId: "lo-fi pack",
    });
    expect(placeFor("/cart")).toEqual({ kind: "cart" });
    expect(placeFor("/checkout")).toEqual({ kind: "checkout" });
  });

  test("leaves Flik’s own pages out", () => {
    for (const path of [
      "/",
      "/pricing",
      "/categories/templates",
      "/store",
      "/store/%",
    ]) {
      expect(placeFor(path)).toBeNull();
    }
  });
});

describe("sourceFor", () => {
  test("keeps the site’s name and nothing else", () => {
    expect(
      sourceFor("https://www.news.example/a?q=secret", "flikapp.xyz", true)
    ).toBe("news.example");
  });

  test("tells a shared link from browsing Flik", () => {
    expect(sourceFor("", "flikapp.xyz", true)).toBe("direct");
    expect(sourceFor("", "flikapp.xyz", false)).toBe("flik");
    expect(sourceFor("https://flikapp.xyz/", "flikapp.xyz", true)).toBe(
      "direct"
    );
  });
});

describe("continueVisit", () => {
  const start = () => ({ id: "new", source: "direct" });
  const saved = JSON.stringify({ id: "old", seenAt: 1000, source: "flik" });

  test("carries on a visit from a few minutes ago", () => {
    expect(continueVisit(saved, 60_000, start)).toEqual({
      id: "old",
      seenAt: 60_000,
      source: "flik",
    });
  });

  test("starts again after half an hour, or when nothing usable is saved", () => {
    expect(continueVisit(saved, 1000 + 30 * 60_000, start).id).toBe("new");
    expect(continueVisit(null, 0, start).id).toBe("new");
    expect(continueVisit("{", 0, start).id).toBe("new");
    expect(continueVisit('{"id":4}', 0, start).id).toBe("new");
  });
});
