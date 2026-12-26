import { describe, expect, test } from "bun:test";
import { currencyForCountry, priceBag, priceIn } from "./currency";
import { formatPrice, formatPriceMinor } from "./money";
import { formatMoney } from "./seller-stats";

const both = { name: "Planner", price: 12, priceNgn: 15_000 };
const dollarsOnly = { name: "Icons", price: 5 };
const free = { name: "Sampler", price: 0 };

describe("currencyForCountry", () => {
  test("is the local one where Flik takes it, and dollars elsewhere", () => {
    expect(
      ["NG", "GH", "ke", "CI", "CM", "GB", "DE", "AU"].map(currencyForCountry)
    ).toEqual(["NGN", "GHS", "KES", "XOF", "XAF", "GBP", "EUR", "AUD"]);
    expect(["US", "ZA", "XX", "", null].map(currencyForCountry)).toEqual(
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

test("a price in one currency doesn't stand in for another", () => {
  const shillings = { name: "Kit", price: 9, prices: { KES: 1200 } };
  expect(priceIn(shillings, "KES")).toEqual({ amount: 1200, currency: "KES" });
  expect(priceIn(shillings, "NGN")).toEqual({ amount: 9, currency: "USD" });
  expect(priceBag([shillings, both], "KES").inDollarsFor).toBe("Planner");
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
    expect(formatPrice(99.5, "GHS")).toBe("GH₵99.50");
    expect(formatPrice(12, "CAD")).toBe("CA$12.00");
    expect(formatPrice(1200, "KES")).toBe("KES\u00A01,200");
  });
});

test("an average keeps its cents, even in shillings that have none", () => {
  expect(formatMoney(300_050, "UGX")).toBe("UGX\u00A03,000.50");
  expect(formatMoney(300_000, "UGX")).toBe("UGX\u00A03,000");
});
