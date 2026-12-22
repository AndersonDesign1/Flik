"use client";

import {
  ArrowLeftIcon as ArrowLeft,
  CircleNotchIcon as Loader2,
  LockSimpleIcon as Lock,
} from "@phosphor-icons/react/ssr";
import { useAction, useConvexAuth } from "convex/react";
import { ConvexError } from "convex/values";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/contexts/cart-context";
import { usePricedCart } from "@/hooks/use-priced-cart";
import { api } from "../../../../convex/_generated/api";

function formatPrice(amount: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount);
}

interface CheckoutError {
  /** Set when the buyer already has an open checkout for these products. */
  checkoutUrl?: string;
  message: string;
}

function readError(error: unknown): CheckoutError {
  const fallback = "We couldn't start checkout. Try again.";
  if (error instanceof ConvexError) {
    const data = error.data as
      | { message?: string; checkoutUrl?: string }
      | string;
    if (typeof data === "string") {
      return { message: data };
    }
    return { message: data.message ?? fallback, checkoutUrl: data.checkoutUrl };
  }
  return { message: fallback };
}

export default function CheckoutPage() {
  const { clearCart } = useCart();
  const { amountMinor, isPricing, items, totalPrice } = usePricedCart();
  const { isAuthenticated, isLoading } = useConvexAuth();
  const startCheckout = useAction(api.payments.startCheckout);
  const router = useRouter();
  const [isStarting, setIsStarting] = useState(false);
  const [error, setError] = useState<CheckoutError | null>(null);

  const sellers = new Set(items.map((item) => item.seller));
  const hasManyStores = sellers.size > 1;
  const hasUnavailable = items.some((item) => !item.available);

  const handlePay = async () => {
    setError(null);
    setIsStarting(true);
    try {
      const { orderId, checkoutUrl } = await startCheckout({
        expectedAmountMinor: amountMinor,
        productIds: items.map((item) => item.id),
      });
      if (checkoutUrl) {
        // Bachs hosts the payment page and sends the buyer back to
        // /order/success when they're done.
        window.location.assign(checkoutUrl);
        return;
      }
      // Free products are added to the library straight away.
      clearCart();
      router.push(`/order/success?order=${orderId}`);
    } catch (caught) {
      setError(readError(caught));
      setIsStarting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-4xl flex-col items-center justify-center gap-2 px-6 py-12 text-center">
        <h1 className="font-display text-foreground text-2xl font-bold">
          Your cart is empty
        </h1>
        <div className="flex flex-col items-center gap-6">
          <p className="text-muted-foreground">
            Add a product to your cart to check out.
          </p>
          <Button asChild>
            <Link href="/search">Browse products</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-8 px-6 py-12">
      <Link
        className="text-muted-foreground hover:text-foreground inline-flex w-fit items-center gap-2 text-sm"
        href="/cart"
      >
        <ArrowLeft className="size-4" />
        Back to cart
      </Link>

      <div className="grid gap-8 lg:grid-cols-2">
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <h1 className="font-display text-foreground text-2xl font-bold">
              Checkout
            </h1>
            <p className="text-muted-foreground text-sm">
              You'll pay on a secure Bachs page, by card, bank transfer, mobile
              money or stablecoin. Then you come back here and your downloads
              are in your library.
            </p>
          </div>

          <p className="bg-warning-subtle text-warning rounded-lg px-3 py-2 text-sm">
            Payments run in Bachs test mode, so no real money moves. Use a test
            card such as 4242 4242 4242 4242 with any future date and CVC.
          </p>

          {hasManyStores ? (
            <p className="bg-info-subtle text-info rounded-lg px-3 py-2 text-sm">
              Your cart has products from more than one store. Check out one
              store at a time: remove the others from your cart first.
            </p>
          ) : null}

          {hasUnavailable ? (
            <p className="bg-warning-subtle text-warning rounded-lg px-3 py-2 text-sm text-pretty">
              Something in your cart is no longer for sale. Remove it from your
              cart to check out.
            </p>
          ) : null}

          {error ? (
            <div
              className="bg-danger-subtle text-danger flex flex-col items-start gap-2 rounded-lg px-3 py-2 text-sm"
              role="alert"
            >
              <p>{error.message}</p>
              {error.checkoutUrl ? (
                <a
                  className="inline-flex min-h-11 items-center font-medium underline underline-offset-4"
                  href={error.checkoutUrl}
                >
                  Continue that checkout
                </a>
              ) : null}
            </div>
          ) : null}

          {isAuthenticated || isLoading ? (
            <Button
              className="w-full gap-2"
              disabled={
                isStarting ||
                isLoading ||
                isPricing ||
                hasManyStores ||
                hasUnavailable
              }
              onClick={handlePay}
              size="lg"
            >
              {isStarting ? (
                <Loader2 aria-hidden className="size-4 animate-spin" />
              ) : (
                <Lock aria-hidden className="size-4" />
              )}
              {`Pay ${formatPrice(totalPrice)}`}
            </Button>
          ) : (
            <div className="flex flex-col gap-3">
              <p className="text-muted-foreground text-sm">
                Log in so your purchases are saved to your library.
              </p>
              <div className="flex gap-3">
                <Button asChild className="flex-1">
                  <Link href="/login?redirect=/checkout">Log in</Link>
                </Button>
                <Button asChild className="flex-1" variant="outline">
                  <Link href="/signup">Sign up</Link>
                </Button>
              </div>
            </div>
          )}

          <p className="text-muted-foreground text-center text-xs">
            Secure checkout by Bachs
          </p>
        </div>

        <div className="border-border bg-surface-1 flex h-fit flex-col gap-4 rounded-xl border p-6">
          <h2 className="text-foreground font-semibold">Order summary</h2>
          <div className="flex flex-col gap-4">
            {items.map((item) => (
              <div className="flex justify-between gap-4" key={item.id}>
                <div>
                  <p className="text-foreground text-sm font-medium">
                    {item.name}
                  </p>
                  <p className="text-muted-foreground text-xs">
                    by {item.seller}
                  </p>
                </div>
                <span className="text-foreground text-sm font-medium">
                  {item.available
                    ? formatPrice(item.price)
                    : "No longer for sale"}
                </span>
              </div>
            ))}
          </div>
          <div className="border-border flex justify-between border-t pt-4 font-semibold">
            <span>Total</span>
            <span>{formatPrice(totalPrice)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
