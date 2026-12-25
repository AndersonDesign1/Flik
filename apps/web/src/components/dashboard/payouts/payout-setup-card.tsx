"use client";

import {
  MoneyIcon as Banknote,
  CheckCircleIcon as CheckCircle,
  CircleNotchIcon as Loader2,
} from "@phosphor-icons/react/ssr";
import { useAction, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { api } from "../../../../convex/_generated/api";

/**
 * Connects the seller's store to Bachs so buyers can pay it. Bachs hosts the
 * page where the seller adds their bank; Flik never sees bank details.
 */
type PayoutState = "noAccount" | "bankPending" | "ready";

const COPY: Record<
  PayoutState,
  { title: string; body: string; button: string }
> = {
  noAccount: {
    title: "Set up payouts to start selling",
    body: "Add the bank account you want to be paid to. Bachs hosts this step, so Flik never sees your bank details.",
    button: "Add your bank",
  },
  bankPending: {
    title: "Finish adding your bank",
    body: "Your store takes payments, and your earnings wait in your Bachs balance. Add a bank so they can be paid out to you.",
    button: "Finish adding your bank",
  },
  ready: {
    title: "Your store takes payments",
    body: "Buyers pay through Bachs. Your share lands in your Bachs balance when a payment settles, then goes to your bank.",
    button: "Change bank account",
  },
};

/**
 * Connects the seller's store to Bachs so buyers can pay it. Bachs hosts the
 * page where the seller adds their bank; Flik never sees bank details.
 */
export function PayoutSetupCard() {
  const status = useQuery(api.payments.getMyPayoutStatus);
  const startPayoutSetup = useAction(api.payments.startPayoutSetup);
  const refreshPayoutStatus = useAction(api.payments.refreshPayoutStatus);
  const justAddedBank = useSearchParams().get("bank") === "done";
  const [isOpening, setIsOpening] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const shouldRefresh = status?.connected === true && !status.bankAdded;

  // Ask Bachs directly whether a bank is in: the webhook can land after the
  // seller is redirected back, and stores connected before we tracked banks
  // have no flag yet.
  useEffect(() => {
    if (!shouldRefresh) {
      return;
    }
    refreshPayoutStatus({}).catch(() => {
      // The webhook still marks the bank as added when it arrives.
    });
  }, [shouldRefresh, refreshPayoutStatus]);

  if (status === undefined) {
    return null;
  }

  const openBankSetup = async () => {
    setIsOpening(true);
    setError(null);
    try {
      const { url } = await startPayoutSetup({});
      window.location.assign(url);
    } catch (caught) {
      const data = caught instanceof ConvexError ? caught.data : null;
      setError(
        (data as { message?: string } | null)?.message ??
          "We couldn't open payout setup. Try again."
      );
      setIsOpening(false);
    }
  };

  if (!status.hasStore) {
    return (
      <Card className="flex flex-col gap-3 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <p className="text-foreground font-medium text-pretty">
            Open a store first
          </p>
          <p className="text-muted-foreground text-sm text-pretty">
            Payouts need a store to pay into.
          </p>
        </div>
        <Button asChild>
          <Link href="/sell/start">Start selling</Link>
        </Button>
      </Card>
    );
  }

  let state: PayoutState = "noAccount";
  if (status.bankAdded) {
    state = "ready";
  } else if (status.connected) {
    state = "bankPending";
  }
  const copy = COPY[state];
  const isReady = state === "ready";

  // Once a bank is in, the card shrinks to one line with the way to change it.
  if (isReady) {
    return (
      <Card className="flex flex-wrap items-center justify-between gap-3">
        <p
          aria-live="polite"
          className="text-body-sm flex items-center gap-2"
          role="status"
        >
          <CheckCircle aria-hidden className="text-success size-5 shrink-0" />
          {copy.title}
        </p>
        <Button
          aria-busy={isOpening}
          disabled={isOpening}
          onClick={openBankSetup}
          size="sm"
          variant="outline"
        >
          {isOpening ? (
            <Loader2 aria-hidden className="size-4 animate-spin" />
          ) : null}
          {copy.button}
        </Button>
        {error ? (
          <p
            className="bg-danger-subtle text-danger w-full rounded-lg px-3 py-2 text-sm"
            role="alert"
          >
            {error}
          </p>
        ) : null}
      </Card>
    );
  }

  return (
    <Card className="flex flex-col gap-4 p-6">
      <div className="flex items-start gap-3">
        <div className="bg-brand-soft text-brand flex size-10 shrink-0 items-center justify-center rounded-full">
          <Banknote aria-hidden className="size-5" />
        </div>
        <div aria-live="polite" className="flex flex-col gap-1" role="status">
          <p className="text-foreground font-medium">{copy.title}</p>
          <p className="text-muted-foreground text-sm">{copy.body}</p>
          {justAddedBank ? (
            <p className="text-muted-foreground text-sm text-pretty">
              Back from Bachs? We’re checking your bank details. This page
              updates on its own.
            </p>
          ) : null}
        </div>
      </div>

      {error ? (
        <p
          className="bg-danger-subtle text-danger rounded-lg px-3 py-2 text-sm"
          role="alert"
        >
          {error}
        </p>
      ) : null}

      <div>
        <Button
          aria-busy={isOpening}
          disabled={isOpening}
          onClick={openBankSetup}
        >
          {isOpening ? (
            <Loader2 aria-hidden className="size-4 animate-spin" />
          ) : null}
          {copy.button}
        </Button>
      </div>
    </Card>
  );
}
