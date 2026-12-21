import { StartStoreForm } from "@/components/sell/start-store-form";
import { FocusedLayout } from "@/components/shared/focused-layout";

/** Sellers finishing onboarding see this as its last step. */
const ONBOARDING_STEP = { current: 3, total: 3 };

export default async function StartSellingPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string }>;
}) {
  const { from } = await searchParams;
  const fromOnboarding = from === "onboarding";

  return (
    <FocusedLayout
      exitHref="/buy"
      exitLabel="Back to buying"
      step={fromOnboarding ? ONBOARDING_STEP : undefined}
    >
      <StartStoreForm />
    </FocusedLayout>
  );
}
