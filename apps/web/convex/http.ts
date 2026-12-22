import { httpRouter } from "convex/server";
import { internal } from "./_generated/api";
import { httpAction } from "./_generated/server";
import { authComponent, createAuth } from "./auth";
import { verifyBachsSignature } from "./lib/bachs";

const http = httpRouter();

// Register Better Auth routes
authComponent.registerRoutes(http, createAuth);

/**
 * Bachs webhooks. The signature is checked on the raw body before anything
 * is parsed. A 5xx makes Bachs retry; a 4xx stops retries.
 */
http.route({
  path: "/bachs/webhook",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const rawBody = await request.text();
    const valid = await verifyBachsSignature({
      header: request.headers.get("x-bachs-signature-v2"),
      rawBody,
      secret: process.env.BACHS_WEBHOOK_SECRET ?? "",
    });
    if (!valid) {
      return new Response("Invalid signature", { status: 400 });
    }

    let event: {
      id?: string;
      type?: string;
      account?: string | null;
      data?: unknown;
    };
    try {
      event = JSON.parse(rawBody);
    } catch {
      return new Response("Invalid JSON", { status: 400 });
    }
    if (!(event.id && event.type)) {
      return new Response("Missing event id or type", { status: 400 });
    }

    try {
      const outcome = await ctx.runMutation(
        internal.payments.handleBachsEvent,
        {
          eventId: event.id,
          type: event.type,
          account: event.account ?? undefined,
          data: event.data ?? null,
        }
      );
      if (outcome === "mismatch") {
        // Not handled: Bachs keeps the delivery open and tries it again.
        return new Response("Payment doesn't match its order", { status: 500 });
      }
    } catch (error) {
      console.error("Bachs webhook failed", event.type, error);
      return new Response("Processing failed", { status: 500 });
    }
    return new Response("ok", { status: 200 });
  }),
});

export default http;
