import type { Metadata } from "next";
import { Screens } from "@/components/landing/screens";
import { Answers } from "@/components/pricing/answers";
import { CakeCut } from "@/components/pricing/cake-cut";
import { Included } from "@/components/pricing/included";
import { LastBite } from "@/components/pricing/last-bite";
import { Levels } from "@/components/pricing/levels";
import { FEE_WORDS } from "@/lib/fee-words";

export const metadata: Metadata = {
  title: "Pricing · Flik",
  description: `No monthly fee and no plans. Every store has every feature, and Flik takes ${FEE_WORDS.USD.first} when you sell. The more you sell, the less we take.`,
};

/** One cake, and a thinner slice for Flik as a store grows. */
export default function PricingPage() {
  return (
    <>
      <Screens />
      <CakeCut />
      <Levels />
      <Included />
      <Answers />
      <LastBite />
    </>
  );
}
