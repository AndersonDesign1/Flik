import { describe, expect, test } from "bun:test";
import { checkPrices } from "./product-price";

describe("checkPrices", () => {
  test("a blank price is not a free product", () => {
    expect(checkPrices("", "")).toMatchObject({ ok: false, field: "price" });
    expect(checkPrices("   ", "")).toMatchObject({ ok: false });
  });

  test("an explicit 0 is free", () => {
    expect(checkPrices("0", "")).toEqual({ ok: true, price: 0 });
  });

  test("reads plain amounts", () => {
    expect(checkPrices("12.50", "20")).toEqual({
      ok: true,
      price: 12.5,
      compareAtPrice: 20,
    });
    expect(checkPrices("1,200", "")).toEqual({ ok: true, price: 1200 });
  });

  test("rejects negative and odd amounts", () => {
    expect(checkPrices("-5", "")).toMatchObject({ ok: false, field: "price" });
    expect(checkPrices("12abc", "")).toMatchObject({ ok: false });
    expect(checkPrices("1.234", "")).toMatchObject({ ok: false });
    expect(checkPrices("10", "-1")).toMatchObject({
      ok: false,
      field: "compareAtPrice",
    });
  });

  test("one cent is too little to charge", () => {
    expect(checkPrices("0.01", "")).toMatchObject({
      field: "price",
      ok: false,
    });
    expect(checkPrices("0.02", "")).toEqual({ ok: true, price: 0.02 });
  });

  test("the was price can't be below the price", () => {
    expect(checkPrices("30", "20")).toMatchObject({
      ok: false,
      field: "compareAtPrice",
    });
  });
});
