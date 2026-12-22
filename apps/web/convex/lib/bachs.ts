/**
 * Bachs (https://docs.bachs.io) helpers shared by checkout, payouts and the
 * webhook. Pure functions here are unit-tested in bachs.test.ts.
 */

import type { Realm } from "./realm";
import { demoOff } from "./realm";

const SANDBOX_API_BASE = "https://sandbox-api.bachs.io";

/** Flik's commission on Starter, the only plan billing knows about so far. */
export const STARTER_FEE_RATE = 0.07;

/** The currency Flik prices products in. */
export const DEFAULT_CURRENCY = "USD";

/** Converts a price like 12.5 to minor units (1250). */
export function toMinorUnits(amount: number): number {
  return Math.round(amount * 100);
}

/** Formats minor units the way Bachs expects money: "12.50". */
export function formatMinorUnits(minor: number): string {
  if (!Number.isInteger(minor) || minor < 0) {
    throw new Error(`Invalid amount in minor units: ${minor}`);
  }
  const whole = Math.floor(minor / 100);
  const cents = String(minor % 100).padStart(2, "0");
  return `${whole}.${cents}`;
}

/** Parses a Bachs money string ("12.50") into minor units (1250). */
export function parseMoney(value: string | number | null | undefined) {
  if (value === null || value === undefined) {
    return null;
  }
  const amount = Number(value);
  return Number.isFinite(amount) ? Math.round(amount * 100) : null;
}

/**
 * Flik's cut of a sale, in minor units. Bachs refuses a platform fee of zero
 * or one that is not less than the sale, so small sales are bounded.
 */
export function computePlatformFee(amountMinor: number, rate: number) {
  if (amountMinor <= 1) {
    throw new Error("A paid order must be more than 0.01");
  }
  const fee = Math.round(amountMinor * rate);
  return Math.min(Math.max(fee, 1), amountMinor - 1);
}

function toHex(buffer: ArrayBuffer) {
  return Array.from(new Uint8Array(buffer))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function timingSafeEqual(a: string, b: string) {
  if (a.length !== b.length) {
    return false;
  }
  let diff = 0;
  // Visit every character, whatever matches, so timing reveals nothing.
  for (const [index, char] of [...a].entries()) {
    // biome-ignore lint/suspicious/noBitwiseOperators: constant-time compare
    diff |= char.charCodeAt(0) ^ b.charCodeAt(index);
  }
  return diff === 0;
}

export async function signPayload(
  secret: string,
  timestamp: number,
  rawBody: string
) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(`${timestamp}.${rawBody}`)
  );
  return toHex(signature);
}

/**
 * Checks an `X-Bachs-Signature-V2` header ("t=...,v1=...,v1=...") against
 * the raw body. Any matching v1 passes, so secret rotation keeps working.
 */
export async function verifyBachsSignature({
  header,
  rawBody,
  secret,
  nowSeconds = Math.floor(Date.now() / 1000),
  toleranceSeconds = 300,
}: {
  header: string | null;
  rawBody: string;
  secret: string;
  nowSeconds?: number;
  toleranceSeconds?: number;
}) {
  if (!(header && secret)) {
    return false;
  }
  const parts = header.split(",").map((part) => {
    const index = part.indexOf("=");
    return [part.slice(0, index).trim(), part.slice(index + 1).trim()];
  });
  const timestamp = Number(parts.find(([key]) => key === "t")?.[1]);
  if (
    !Number.isFinite(timestamp) ||
    Math.abs(nowSeconds - timestamp) > toleranceSeconds
  ) {
    return false;
  }
  const expected = await signPayload(secret, timestamp, rawBody);
  return parts
    .filter(([key]) => key === "v1")
    .some(([, signature]) => timingSafeEqual(signature, expected));
}

export class BachsApiError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.name = "BachsApiError";
    this.status = status;
    this.code = code;
  }
}

function getApiKey() {
  const key = process.env.BACHS_API_KEY;
  if (!key) {
    throw new Error("BACHS_API_KEY is not set on this Convex deployment");
  }
  return key;
}

export function getApiBase() {
  return process.env.BACHS_API_BASE ?? SANDBOX_API_BASE;
}

/** Calls the Bachs REST API. Writes should always pass an idempotency key. */
export async function bachsRequest<T>(
  /** The caller's realm. Demo callers never reach Bachs. */
  caller: { realm: Realm },
  path: string,
  options: {
    method?: "GET" | "POST" | "PATCH" | "DELETE";
    body?: unknown;
    idempotencyKey?: string;
    accountId?: string;
  } = {}
): Promise<T> {
  if (caller.realm !== "live") {
    throw demoOff("Real payments");
  }
  const headers: Record<string, string> = {
    Authorization: `Bearer ${getApiKey()}`,
    Accept: "application/json",
  };
  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (options.idempotencyKey) {
    headers["Idempotency-Key"] = options.idempotencyKey;
  }
  if (options.accountId) {
    headers["X-Account-Id"] = options.accountId;
  }

  const response = await fetch(`${getApiBase()}${path}`, {
    method: options.method ?? "GET",
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
  const text = await response.text();
  const data = text ? (JSON.parse(text) as Record<string, unknown>) : {};

  if (!response.ok) {
    const error = (data.error ?? data) as {
      code?: string;
      message?: string;
      detail?: string;
    };
    throw new BachsApiError(
      response.status,
      error.message ??
        error.detail ??
        `Bachs request failed (${response.status})`,
      error.code
    );
  }
  return data as T;
}

export interface BachsCheckoutSession {
  amount: string;
  charge?: { payment_id?: string; id?: string } | null;
  checkout_id: string;
  checkout_url?: string;
  currency: string;
  metadata?: Record<string, string> | null;
  payment_status?: string;
  status: string;
}

// The checkout.completed webhook says `paid`, while GET /v1/checkout-sessions
// reports the charge's own status, `succeeded`. Both mean the money is in.
const PAID_SESSION_STATUSES = new Set(["paid", "succeeded"]);

/** Whether a checkout session fetched from the API has been paid. */
export function isCheckoutSessionPaid(
  session: Pick<BachsCheckoutSession, "status" | "payment_status">
) {
  return (
    session.status === "completed" &&
    PAID_SESSION_STATUSES.has(session.payment_status ?? "")
  );
}

/**
 * Whether money may still be moving on a checkout that isn't open any more,
 * like a bank transfer sent just before the page expired.
 */
export function isPaymentInFlight(
  session: Pick<BachsCheckoutSession, "status" | "payment_status">
) {
  return (
    session.status !== "open" &&
    !isCheckoutSessionPaid(session) &&
    (session.status === "completed" || session.payment_status === "processing")
  );
}
