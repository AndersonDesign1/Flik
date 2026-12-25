import { ClaimYourSpace } from "@/components/landing/claim-your-space";
import { Everything } from "@/components/landing/everything";
import { Hero } from "@/components/landing/hero";
import { HowItWorks } from "@/components/landing/how-it-works";
import { PriceTags } from "@/components/landing/price-tags";
import { Questions } from "@/components/landing/questions";
import { Screens } from "@/components/landing/screens";
import { SoldInAFlik } from "@/components/landing/sold-in-a-flik";
import { WhatYouCanSell } from "@/components/landing/what-you-can-sell";
import { WhoIsIn } from "@/components/landing/who-is-in";
import { YourStore } from "@/components/landing/your-store";

export default function StorefrontPage() {
  return (
    <>
      <Screens />
      <Hero />
      <WhatYouCanSell />
      <HowItWorks />
      <SoldInAFlik />
      <Everything />
      <YourStore />
      <WhoIsIn />
      <PriceTags />
      <Questions />
      <ClaimYourSpace />
    </>
  );
}
