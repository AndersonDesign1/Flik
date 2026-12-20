"use client";

import { BankIcon as Bank } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

/** Shown once money has come in but no bank is there to pay it out to. */
export function PayoutNudge({ earned }: { earned: string }) {
  return (
    <Card className="flex flex-wrap items-center gap-4">
      <span className="bg-brand-soft text-brand-soft-foreground flex size-10 shrink-0 items-center justify-center rounded-lg">
        <Bank aria-hidden className="size-5" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="text-body font-medium text-pretty">
          Add a bank to get paid
        </p>
        <p className="text-body-sm text-muted-foreground text-pretty">
          You’ve earned {earned} so far. It waits in your Bachs balance until a
          bank is added.
        </p>
      </div>
      <Button asChild variant="outline">
        <Link href="/dashboard/payouts">Add your bank</Link>
      </Button>
    </Card>
  );
}
