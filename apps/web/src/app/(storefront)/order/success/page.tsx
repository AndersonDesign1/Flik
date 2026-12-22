"use client";

import {
  CheckCircleIcon as CheckCircle,
  ClockIcon as Clock,
  XCircleIcon as XCircle,
} from "@phosphor-icons/react/ssr";
import { useAction, useQuery } from "convex/react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/contexts/cart-context";
import { api } from "../../../../../convex/_generated/api";
import type { Id } from "../../../../../convex/_generated/dataModel";

const SYNC_INTERVAL_MS = 3000;
const MAX_SYNC_ATTEMPTS = 10;

function formatPrice(amount: number, currency: string) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(
    amount
  );
}

function OrderStatus() {
  const orderId = useSearchParams().get("order") ?? "";
  const order = useQuery(api.payments.getMyOrder, { orderId });
  const syncMyOrder = useAction(api.payments.syncMyOrder);
  const { removeItem } = useCart();
  const attempts = useRef(0);

  // The webhook normally marks the order paid within seconds. If it hasn't
  // yet, ask Bachs directly a few times. A cancelled order is checked too: its
  // page can still be paid after it closes, by a slow bank transfer.
  useEffect(() => {
    if (!order || order.status === "paid" || order.status === "failed") {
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
  }, [order, syncMyOrder]);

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
    return <p className="text-muted-foreground">Loading your order…</p>;
  }

  if (order === null) {
    return (
      <>
        <h1 className="font-display text-foreground text-3xl font-bold">
          We couldn't find that order
        </h1>
        <p className="text-muted-foreground max-w-md">
          Log in with the account you bought with, then check your library.
        </p>
        <Button asChild>
          <Link href="/buy/library">Go to your library</Link>
        </Button>
      </>
    );
  }

  const paid = order.status === "paid";
  const pending = order.status === "pending";
  let Icon = XCircle;
  let iconClass = "bg-danger-subtle text-danger";
  if (paid) {
    Icon = CheckCircle;
    iconClass = "bg-success-subtle text-success";
  } else if (pending) {
    Icon = Clock;
    iconClass = "bg-warning-subtle text-warning";
  }

  let heading = "Payment didn't go through";
  let body = "Nothing was charged. Go back to your cart to try again.";
  if (paid) {
    heading = "You're all set";
    body = order.paidTwice
      ? "You had already paid for some of this, so you’ve been charged twice. We’ve flagged it for the Flik team to look at."
      : "Your downloads are in your library, ready whenever you are.";
  } else if (pending) {
    heading = "Confirming your payment";
    body =
      "This usually takes a few seconds. Bank transfers and stablecoin payments can take a little longer. You can leave this page; your library updates on its own.";
  } else if (order.status === "cancelled") {
    heading = "This checkout has closed";
    body =
      "If you’ve already paid, don’t pay again: your downloads appear in your library when the money arrives. If you haven’t, go back to your cart to start over.";
  }

  return (
    <>
      <div
        className={`flex size-20 items-center justify-center rounded-full ${iconClass}`}
      >
        <Icon className="size-10" />
      </div>
      {/* Announced when the payment is confirmed or fails. */}
      <div
        aria-live="polite"
        className="flex flex-col items-center gap-6"
        role="status"
      >
        <h1 className="font-display text-foreground text-3xl font-bold">
          {heading}
        </h1>
        <p className="text-muted-foreground max-w-md">{body}</p>
      </div>

      <div className="border-border bg-surface-1 flex w-full max-w-sm flex-col gap-4 rounded-xl border p-6 text-left">
        <div className="flex flex-col gap-3">
          <p className="text-muted-foreground text-xs">
            {order.storeName ? `From ${order.storeName}` : "Your order"}
          </p>
          <ul className="flex flex-col gap-2">
            {order.items.map((item) => (
              <li className="text-foreground text-sm" key={item.productId}>
                {item.name}
              </li>
            ))}
          </ul>
        </div>
        <div className="border-border flex justify-between border-t pt-3 text-sm font-semibold">
          <span>Total</span>
          <span>{formatPrice(order.amount, order.currency)}</span>
        </div>
      </div>

      <div className="flex gap-4">
        {paid ? (
          <Button asChild>
            <Link href="/buy/library">Go to your library</Link>
          </Button>
        ) : (
          <Button asChild variant={pending ? "outline" : "default"}>
            <Link href="/cart">Back to cart</Link>
          </Button>
        )}
        <Button asChild variant="outline">
          <Link href="/search">Keep browsing</Link>
        </Button>
      </div>
    </>
  );
}

export default function OrderSuccessPage() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-2xl flex-col items-center justify-center gap-6 px-6 py-12 text-center">
      <Suspense
        fallback={<p className="text-muted-foreground">Loading your order…</p>}
      >
        <OrderStatus />
      </Suspense>
    </div>
  );
}
