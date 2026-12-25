import { Suspense } from "react";
import { HelpCentre } from "@/components/sell/help-centre";

export default function HelpCentrePage() {
  // The search lives in the address, which is read on the client.
  return (
    <Suspense fallback={null}>
      <HelpCentre feedbackHref="/sell/feedback" />
    </Suspense>
  );
}
