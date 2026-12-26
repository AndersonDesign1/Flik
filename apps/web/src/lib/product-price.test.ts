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
    expect(checkPrices("1,000", "")).toEqual({ ok: true, price: 1000 });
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

  test("a dollar price has to be an amount Bachs can charge", () => {
    for (const dollars of ["0.50", "0.99", "1000.01"]) {
      expect(checkPrices(dollars, "")).toMatchObject({
        ok: false,
        field: "price",
      });
    }
    expect(checkPrices("1", "")).toEqual({ ok: true, price: 1 });
  });

  test("the was price can't be below the price", () => {
    expect(checkPrices("30", "20")).toMatchObject({
      ok: false,
      field: "compareAtPrice",
    });
  });

  test("a naira price is optional", () => {
    expect(checkPrices("12", "", "")).toEqual({ ok: true, price: 12 });
    expect(checkPrices("12", "20", "15,000")).toEqual({
      ok: true,
      price: 12,
      priceNgn: 15_000,
      compareAtPrice: 20,
    });
  });

  test("a naira price has to be an amount Bachs can charge", () => {
    for (const naira of ["abc", "0", "50", "99999999"]) {
      expect(checkPrices("12", "", naira)).toMatchObject({
        ok: false,
        field: "priceNgn",
      });
    }
  });

  test("a free product drops the naira price", () => {
    expect(checkPrices("0", "", "15000")).toEqual({ ok: true, price: 0 });
  });
});
