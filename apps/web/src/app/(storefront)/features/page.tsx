import type { Metadata } from "next";
import { Closing } from "@/components/features/closing";
import { CountJob } from "@/components/features/count-job";
import { DeliverJob } from "@/components/features/deliver-job";
import { LooksJob } from "@/components/features/looks-job";
import { Opening } from "@/components/features/opening";
import { PaydayJob } from "@/components/features/payday-job";
import { PriceJob } from "@/components/features/price-job";
import { Workbench } from "@/components/features/workbench";
import { Screens } from "@/components/landing/screens";

export const metadata: Metadata = {
  title: "Features · Flik",
  description:
    "Sell files, deliver them, get paid, pick a layout and keep count. What Flik does today, and what’s next.",
};

/** One pocket tool, and the five jobs it does. */
export default function FeaturesPage() {
  return (
    <>
      <Screens />
      <Opening />
      <PriceJob />
      <DeliverJob />
      <PaydayJob />
      <LooksJob />
      <CountJob />
      <Workbench />
      <Closing />
    </>
  );
}
