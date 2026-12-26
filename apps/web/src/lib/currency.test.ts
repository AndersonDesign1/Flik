import { describe, expect, test } from "bun:test";
import { currencyForCountry, priceBag, priceIn } from "./currency";
import { formatPrice, formatPriceMinor } from "./money";

const both = { name: "Planner", price: 12, priceNgn: 15_000 };
const dollarsOnly = { name: "Icons", price: 5 };
const free = { name: "Sampler", price: 0 };

describe("currencyForCountry", () => {
  test("is naira in Nigeria and dollars everywhere else", () => {
    expect(currencyForCountry("NG")).toBe("NGN");
    expect(["GH", "US", "XX", "", null].map(currencyForCountry)).toEqual(
      Array.from({ length: 5 }, () => "USD" as const)
    );
  });
});

describe("priceIn", () => {
  test("uses the naira price only when there is one", () => {
    expect(priceIn(both, "NGN")).toEqual({ amount: 15_000, currency: "NGN" });
    expect(priceIn(both, "USD")).toEqual({ amount: 12, currency: "USD" });
    expect(priceIn(dollarsOnly, "NGN")).toEqual({
      amount: 5,
      currency: "USD",
    });
  });
});

describe("priceBag", () => {
  test("adds up in naira when everything paid has a naira price", () => {
    expect(priceBag([both, free], "NGN")).toEqual({
      currency: "NGN",
      inDollarsFor: undefined,
      total: 15_000,
    });
  });

  test("falls back to dollars and names the product behind it", () => {
    expect(priceBag([both, dollarsOnly], "NGN")).toEqual({
      currency: "USD",
      inDollarsFor: "Icons",
      total: 17,
    });
  });

  test("has nothing to explain to someone paying in dollars", () => {
    expect(priceBag([both, dollarsOnly], "USD")).toEqual({
      currency: "USD",
      inDollarsFor: undefined,
      total: 17,
    });
  });
});

describe("formatPrice", () => {
  test("shows cents in dollars, and kobo only when there are any", () => {
    expect(formatPrice(29)).toBe("$29.00");
    expect(formatPrice(15_000, "NGN")).toBe("₦15,000");
    expect(formatPrice(1499.5, "NGN")).toBe("₦1,499.50");
    expect(formatPrice(15_000, "ngn")).toBe("₦15,000");
    expect(formatPriceMinor(1_500_000, "NGN")).toBe("₦15,000");
    expect(formatPriceMinor(2905)).toBe("$29.05");
  });
});
