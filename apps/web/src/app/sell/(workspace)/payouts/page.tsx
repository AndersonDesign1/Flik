import { Suspense } from "react";
import { LivePayouts } from "@/components/dashboard/live/live-payouts";
import { PayoutSetupCard } from "@/components/dashboard/payouts/payout-setup-card";
import { PayoutsContent } from "@/components/dashboard/payouts/payouts-content";
import { getViewerDashboardMode } from "@/lib/dashboard-mode";
import { getPayoutsData } from "@/lib/data";

export default async function PayoutsPage() {
  const isDemo = (await getViewerDashboardMode()) === "demo";

  return (
    <div className="flex flex-col gap-6">
      <Suspense fallback={null}>
        <PayoutSetupCard />
      </Suspense>
      {isDemo ? (
        <PayoutsContent data={await getPayoutsData("demo")} />
      ) : (
        <LivePayouts />
      )}
    </div>
  );
}
