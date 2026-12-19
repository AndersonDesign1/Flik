import { describe, expect, test } from "bun:test";
import {
  computePlatformFee,
  formatMinorUnits,
  isCheckoutSessionPaid,
  parseMoney,
  signPayload,
  toMinorUnits,
  verifyBachsSignature,
} from "./bachs";

describe("money", () => {
  test("converts prices to minor units without float drift", () => {
    expect(toMinorUnits(12)).toBe(1200);
    expect(toMinorUnits(19.99)).toBe(1999);
    expect(toMinorUnits(0.1 + 0.2)).toBe(30);
  });

  test("formats minor units as Bachs money strings", () => {
    expect(formatMinorUnits(1200)).toBe("12.00");
    expect(formatMinorUnits(5)).toBe("0.05");
    expect(formatMinorUnits(123_456)).toBe("1234.56");
    expect(() => formatMinorUnits(1.5)).toThrow();
  });

  test("parses Bachs money strings", () => {
    expect(parseMoney("12.00")).toBe(1200);
    expect(parseMoney("0.84")).toBe(84);
    expect(parseMoney(null)).toBeNull();
    expect(parseMoney("abc")).toBeNull();
  });
});

describe("computePlatformFee", () => {
  test("takes 7% on Starter", () => {
    expect(computePlatformFee(1200, 0.07)).toBe(84);
    expect(computePlatformFee(10_000, 0.07)).toBe(700);
  });

  test("never charges zero or the whole sale, which Bachs refuses", () => {
    expect(computePlatformFee(2, 0.07)).toBe(1);
    expect(computePlatformFee(10, 0.99)).toBe(9);
  });

  test("refuses orders too small to split", () => {
    expect(() => computePlatformFee(1, 0.07)).toThrow();
    expect(() => computePlatformFee(0, 0.07)).toThrow();
  });
});

describe("verifyBachsSignature", () => {
  const secret = "whsec_test";
  const rawBody = '{"id":"evt_1","type":"checkout.completed"}';
  const now = 1_760_000_000;

  async function header(t = now, body = rawBody, key = secret) {
    return `t=${t},v1=${await signPayload(key, t, body)}`;
  }

  test("accepts a valid signature", async () => {
    expect(
      await verifyBachsSignature({
        header: await header(),
        rawBody,
        secret,
        nowSeconds: now,
      })
    ).toBe(true);
  });

  test("accepts any matching v1 during a secret rotation", async () => {
    const valid = await signPayload(secret, now, rawBody);
    expect(
      await verifyBachsSignature({
        header: `t=${now},v1=${"0".repeat(64)},v1=${valid}`,
        rawBody,
        secret,
        nowSeconds: now,
      })
    ).toBe(true);
  });

  test("rejects a changed body", async () => {
    expect(
      await verifyBachsSignature({
        header: await header(),
        rawBody: rawBody.replace("evt_1", "evt_2"),
        secret,
        nowSeconds: now,
      })
    ).toBe(false);
  });

  test("rejects the wrong secret", async () => {
    expect(
      await verifyBachsSignature({
        header: await header(now, rawBody, "whsec_other"),
        rawBody,
        secret,
        nowSeconds: now,
      })
    ).toBe(false);
  });

  test("rejects old deliveries, so a captured request can't be replayed", async () => {
    expect(
      await verifyBachsSignature({
        header: await header(now - 301),
        rawBody,
        secret,
        nowSeconds: now,
      })
    ).toBe(false);
  });

  test("rejects a missing header or secret", async () => {
    expect(await verifyBachsSignature({ header: null, rawBody, secret })).toBe(
      false
    );
    expect(
      await verifyBachsSignature({
        header: await header(),
        rawBody,
        secret: "",
        nowSeconds: now,
      })
    ).toBe(false);
  });
});

describe("isCheckoutSessionPaid", () => {
  test("a completed session the API reports as succeeded is paid", () => {
    expect(
      isCheckoutSessionPaid({
        status: "completed",
        payment_status: "succeeded",
      })
    ).toBe(true);
  });

  test("a completed session reported as paid is paid", () => {
    expect(
      isCheckoutSessionPaid({ status: "completed", payment_status: "paid" })
    ).toBe(true);
  });

  test("open, free or unpaid sessions are not paid", () => {
    expect(
      isCheckoutSessionPaid({ status: "open", payment_status: "succeeded" })
    ).toBe(false);
    expect(
      isCheckoutSessionPaid({
        status: "completed",
        payment_status: "no_payment_required",
      })
    ).toBe(false);
    expect(
      isCheckoutSessionPaid({
        status: "completed",
        payment_status: "requires_payment_method",
      })
    ).toBe(false);
  });
});
