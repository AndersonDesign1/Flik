import type { Metadata } from "next";
import { Screens } from "@/components/landing/screens";
import { Answers } from "@/components/pricing/answers";
import { CakeCut } from "@/components/pricing/cake-cut";
import { LastBite } from "@/components/pricing/last-bite";
import { PlanTable } from "@/components/pricing/plan-table";
import { Stacks } from "@/components/pricing/stacks";

export const metadata: Metadata = {
  title: "Pricing · Flik",
  description:
    "Start free and pay a fee only when you sell. Starter 7% per sale, Pro $29/month and 5%, Business $79/month and 3%.",
};

/** One cake, cut three ways. */
export default function PricingPage() {
  return (
    <>
      <Screens />
      <CakeCut />
      <Stacks />
      <PlanTable />
      <Answers />
      <LastBite />
    </>
  );
}
