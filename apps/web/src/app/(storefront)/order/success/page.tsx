"use client";

import { useAction, useQuery } from "convex/react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef } from "react";
import { BagPage, BagTitle, BagTotal } from "@/components/bag/bag-page";
import { Button } from "@/components/ui/button";
import { useCart } from "@/contexts/cart-context";
import { formatPrice } from "@/lib/money";
import { api } from "../../../../../convex/_generated/api";
import type { Id } from "../../../../../convex/_generated/dataModel";

const SYNC_INTERVAL_MS = 3000;
const MAX_SYNC_ATTEMPTS = 10;

/** What each state of the order says, and the colour of the floor. */
const STATES = {
  failed: {
    body: "Nothing was charged. Go back to your bag to try again.",
    ground: "bg-tint-pink",
    heading: "Payment didn’t go through",
  },
  paid: {
    body: "Your downloads are in your library, ready whenever you are.",
    ground: "bg-tint-violet",
    heading: "All yours",
  },
  pending: {
    body: "This usually takes a few seconds, or longer by bank transfer. You can leave this page: your library updates on its own.",
    ground: "bg-tint-violet",
    heading: "Confirming your payment",
  },
};

/** For someone who made an account to buy and hasn't confirmed it yet. */
const CONFIRM_FIRST =
  "Your downloads are in your library. Confirm your email to open it: we’ll ask for the code we sent you.";

function OrderStatus() {
  const orderId = useSearchParams().get("order") ?? "";
  const order = useQuery(api.payments.getMyOrder, { orderId });
  const me = useQuery(api.users.getCurrentUser);
  const syncMyOrder = useAction(api.payments.syncMyOrder);
  const { removeItem } = useCart();
  const attempts = useRef(0);

  // The webhook normally marks the order paid within seconds. If it hasn't
  // yet, ask Bachs directly a few times.
  useEffect(() => {
    if (order?.status !== "pending") {
      return;
    }
    const timer = setInterval(() => {
      attempts.current += 1;
      if (attempts.current > MAX_SYNC_ATTEMPTS) {
        clearInterval(timer);
        return;
      }
      syncMyOrder({ orderId: order._id as Id<"orders"> }).catch(() => {
        // The next attempt or the webhook will catch up.
      });
    }, SYNC_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [order?._id, order?.status, syncMyOrder]);

  // Take only this order's products out of the cart: an old success link
  // must not wipe a cart the buyer has filled since.
  const paidProductIds =
    order?.status === "paid"
      ? order.items.map((item) => item.productId).join(",")
      : "";
  useEffect(() => {
    for (const productId of paidProductIds.split(",").filter(Boolean)) {
      removeItem(productId);
    }
  }, [paidProductIds, removeItem]);

  if (order === undefined) {
    return <Waiting />;
  }

  if (order === null) {
    return (
      <BagPage ground="bg-tint-sand" items={[]} mood="empty">
        <div className="flex flex-col gap-3">
          <BagTitle>We couldn’t find that order</BagTitle>
          <p className="text-body-lg text-muted-foreground text-pretty">
            Log in with the account you bought with, then check your library.
          </p>
        </div>
        <Button asChild className="self-start" size="lg">
          <Link href="/buy/library">Go to your library</Link>
        </Button>
      </BagPage>
    );
  }

  const paid = order.status === "paid";
  const pending = order.status === "pending";
  const { body, ground, heading } =
    STATES[order.status as keyof typeof STATES] ?? STATES.failed;
  // The library asks for a confirmed email first, and sends them to do it.
  const mustConfirm = paid && me?.emailVerified === false;
  const message = mustConfirm ? CONFIRM_FIRST : body;

  return (
    <BagPage
      ground={ground}
      items={order.items.map(({ name, productId }) => ({
        id: productId,
        name,
      }))}
      mood={paid ? "paid" : undefined}
    >
      {/* Announced when the payment is confirmed or fails. */}
      <div aria-live="polite" className="flex flex-col gap-3" role="status">
        <BagTitle>{heading}</BagTitle>
        <p className="text-body-lg text-muted-foreground text-pretty">
          {message}
        </p>
      </div>

      <div className="flex flex-col gap-4">
        <p className="text-body-sm text-muted-foreground">
          {order.storeName ? `From ${order.storeName}` : "Your order"}
        </p>
        <ul>
          {order.items.map((item) => (
            <li
              className="text-title-3 border-border border-b py-3 text-pretty"
              key={item.productId}
            >
              {item.name}
            </li>
          ))}
        </ul>
        <BagTotal>{formatPrice(order.amount, order.currency)}</BagTotal>
      </div>

      <div className="flex flex-wrap gap-3">
        {paid ? (
          <Button asChild size="lg">
            <Link href="/buy/library">
              {mustConfirm ? "Confirm your email" : "Go to your library"}
            </Link>
          </Button>
        ) : (
          <Button asChild size="lg" variant={pending ? "outline" : "default"}>
            <Link href="/cart">Back to your bag</Link>
          </Button>
        )}
        <Button asChild size="lg" variant="outline">
          <Link href="/search">Keep browsing</Link>
        </Button>
      </div>
    </BagPage>
  );
}

function Waiting() {
  return (
    <BagPage ground="bg-tint-violet" items={[]}>
      <p className="text-body-lg text-muted-foreground">Loading your order…</p>
    </BagPage>
  );
}

export default function OrderSuccessPage() {
  return (
    <Suspense fallback={<Waiting />}>
      <OrderStatus />
    </Suspense>
  );
}
