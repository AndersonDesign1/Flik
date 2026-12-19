"use client";

import { useAction, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { Banknote, CheckCircle } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { api } from "../../../../convex/_generated/api";

/**
 * Connects the seller's store to Bachs so buyers can pay it. Bachs hosts the
 * page where the seller adds their bank; Flik never sees bank details.
 */
export function PayoutSetupCard() {
  const status = useQuery(api.payments.getMyPayoutStatus);
  const startPayoutSetup = useAction(api.payments.startPayoutSetup);
  const justAddedBank = useSearchParams().get("bank") === "done";
  const [isOpening, setIsOpening] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
        <div>
          <p className="text-foreground font-medium">Open a store first</p>
          <p className="text-muted-foreground text-sm">
            Payouts need a store to pay into.
          </p>
        </div>
        <Button asChild>
          <Link href="/account/start-selling">Start selling</Link>
        </Button>
      </Card>
    );
  }

  let buttonLabel = status.connected ? "Change bank account" : "Add your bank";
  if (isOpening) {
    buttonLabel = "Opening Bachs…";
  }

  return (
    <Card className="flex flex-col gap-4 p-6">
      <div className="flex items-start gap-3">
        <div
          className={`flex size-10 shrink-0 items-center justify-center rounded-full ${
            status.connected
              ? "bg-success-subtle text-success"
              : "bg-primary-violet-50 text-primary"
          }`}
        >
          {status.connected ? (
            <CheckCircle className="size-5" />
          ) : (
            <Banknote className="size-5" />
          )}
        </div>
        <div className="flex flex-col gap-1">
          <p className="text-foreground font-medium">
            {status.connected
              ? "Your store takes payments"
              : "Set up payouts to start selling"}
          </p>
          <p className="text-muted-foreground text-sm">
            {status.connected
              ? "Buyers pay through Bachs. Your share lands in your Bachs balance when a payment settles, then goes to your bank."
              : "Add the bank account you want to be paid to. Bachs hosts this step, so Flik never sees your bank details."}
          </p>
          {justAddedBank ? (
            <p className="text-success text-sm">
              Thanks. Bachs is checking your bank details.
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
          disabled={isOpening}
          onClick={openBankSetup}
          variant={status.connected ? "outline" : "default"}
        >
          {buttonLabel}
        </Button>
      </div>
    </Card>
  );
}
