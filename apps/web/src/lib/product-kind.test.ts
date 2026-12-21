import { describe, expect, test } from "bun:test";
import { kindLabel, kindTone, productKind } from "./product-kind";

describe("productKind", () => {
  test("maps known categories and falls back to other", () => {
    expect(productKind("Templates")).toBe("templates");
    expect(productKind("music")).toBe("other");
    expect(productKind(undefined)).toBe("other");
    expect(productKind("__proto__")).toBe("other");
    expect(productKind("constructor")).toBe("other");
    expect(kindTone("toString")).toBe("gray");
  });

  test("gives each kind its tile hue and label", () => {
    expect(kindTone("courses")).toBe("blue");
    expect(kindTone("templates")).toBe("pink");
    expect(kindLabel("ebooks")).toBe("eBook");
    expect(kindTone("nope")).toBe("gray");
  });
});
