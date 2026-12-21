import { Suspense } from "react";
import { LivePayouts } from "@/components/dashboard/live/live-payouts";
import { PayoutSetupCard } from "@/components/dashboard/payouts/payout-setup-card";

export default function PayoutsPage() {
  return (
    <div className="flex flex-col gap-6">
      <Suspense fallback={null}>
        <PayoutSetupCard />
      </Suspense>
      <LivePayouts />
    </div>
  );
}
