"use client";

import {
  ArrowLeftIcon as ArrowLeft,
  CircleNotchIcon as Loader,
  LockSimpleIcon as Lock,
} from "@phosphor-icons/react/ssr";
import { useAction, useConvexAuth } from "convex/react";
import { ConvexError } from "convex/values";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  BagLine,
  BagPage,
  BagTitle,
  BagTotal,
  EmptyBag,
} from "@/components/bag/bag-page";
import { BagCurrency, useBagPrice } from "@/components/bag/bag-price";
import { Button } from "@/components/ui/button";
import { useCart } from "@/contexts/cart-context";
import { api } from "../../../../convex/_generated/api";
import type { Currency } from "../../../../convex/lib/fees";
import { rulesFor } from "../../../../convex/lib/fees";

interface CheckoutError {
  /** Set when the buyer already has an open checkout for these products. */
  checkoutUrl?: string;
  message: string;
}

function readError(error: unknown): CheckoutError {
  const fallback = "We couldn’t start checkout. Try again.";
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

function payLine({
  currency,
  isFree,
}: {
  currency: Currency;
  isFree: boolean;
}) {
  if (isFree) {
    return "There’s nothing to pay.";
  }
  const { kind, name } = rulesFor(currency);
  const how = {
    card: `by card in ${name}`,
    mobile: `by mobile money in ${name}`,
    naira: "by Nigerian card, bank transfer or OPay",
  };
  return `You’ll pay on a secure Bachs page, ${how[kind]}.`;
}

export default function CheckoutPage() {
  const { clearCart, isLoaded, items } = useCart();
  const bag = useBagPrice(items);
  const { isAuthenticated, isLoading } = useConvexAuth();
  const startCheckout = useAction(api.payments.startCheckout);
  const router = useRouter();
  const [isStarting, setIsStarting] = useState(false);
  const [error, setError] = useState<CheckoutError | null>(null);

  const sellers = new Set(items.map((item) => item.seller));
  const hasManyStores = sellers.size > 1;

  const handlePay = async () => {
    setError(null);
    setIsStarting(true);
    try {
      const { orderId, checkoutUrl } = await startCheckout({
        currency: bag.currency,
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

  if (!isLoaded) {
    return <div className="bg-tint-blue -mt-16 min-h-svh" />;
  }

  if (items.length === 0) {
    return (
      <EmptyBag>
        <Button asChild className="self-start" size="lg">
          <Link href="/search">Browse products</Link>
        </Button>
      </EmptyBag>
    );
  }

  return (
    <BagPage ground="bg-tint-blue" items={items}>
      <div className="flex flex-col items-start gap-3">
        <Button asChild className="-ms-3" size="sm" variant="ghost">
          <Link href="/cart">
            <ArrowLeft aria-hidden />
            Back to your bag
          </Link>
        </Button>
        <BagTitle>Check out</BagTitle>
        <p className="text-body text-muted-foreground text-pretty">
          {payLine(bag)} Your downloads land in your library.
        </p>
      </div>

      <div className="flex flex-col gap-6">
        <ul>
          {items.map((item) => (
            <BagLine
              item={item}
              key={item.id}
              price={bag.priceOf(item)}
              seller={item.seller}
            />
          ))}
        </ul>
        <BagTotal>{bag.total}</BagTotal>
        <BagCurrency
          disabled={isStarting}
          inDollarsFor={bag.inDollarsFor}
          items={items}
        />
      </div>

      <div className="flex flex-col gap-3">
        <p className="bg-warning-subtle text-warning text-body-sm rounded-lg px-3 py-2 text-pretty">
          Payments run in Bachs test mode, so no real money moves.{" "}
          {rulesFor(bag.currency).kind === "card"
            ? "Use a test card such as 4242 4242 4242 4242 with any future date and CVC."
            : "The payment page has test details to use."}
        </p>

        {bag.currency === "NGN" && !bag.isFree ? (
          <p className="bg-info-subtle text-info text-body-sm rounded-lg px-3 py-2 text-pretty">
            If you pay with OPay, the payment can’t be refunded.
          </p>
        ) : null}

        {hasManyStores ? (
          <p className="bg-info-subtle text-info text-body-sm rounded-lg px-3 py-2 text-pretty">
            Your bag has products from more than one store. Check out one store
            at a time: take the others out first.
          </p>
        ) : null}

        {error ? (
          <div
            className="bg-danger-subtle text-danger text-body-sm flex flex-col items-start gap-2 rounded-lg px-3 py-2"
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
            aria-busy={isStarting}
            className="w-full"
            disabled={isStarting || isLoading || hasManyStores}
            onClick={handlePay}
            size="lg"
            variant="brand"
          >
            {isStarting ? (
              <Loader aria-hidden className="animate-spin" />
            ) : (
              <Lock aria-hidden />
            )}
            {bag.isFree ? "Get it free" : `Pay ${bag.total}`}
          </Button>
        ) : (
          <>
            <p className="text-body-sm text-muted-foreground text-pretty">
              Log in so your purchases are saved to your library.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <Button asChild size="lg">
                <Link href="/login?redirect=/checkout">Log in</Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/signup">Sign up</Link>
              </Button>
            </div>
          </>
        )}
      </div>
    </BagPage>
  );
}
