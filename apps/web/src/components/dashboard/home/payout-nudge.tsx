"use client";

import { BankIcon as Bank } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { IconTile } from "@/components/ui/icon-tile";

/**
 * The KPI strip's alert row once money has come in but no bank is there
 * to pay it out to.
 */
export function PayoutNudge({ earned }: { earned: string }) {
  return (
    <>
      <IconTile icon={Bank} tone="green" />
      <p className="text-body-sm min-w-0 flex-1 text-pretty">
        <span className="font-medium">Add a bank to get paid.</span>{" "}
        <span className="text-muted-foreground">
          {earned} waits in your Bachs balance until you do.
        </span>
      </p>
      <Button asChild size="sm" variant="quiet">
        <Link href="/sell/payouts">Add your bank</Link>
      </Button>
    </>
  );
}
