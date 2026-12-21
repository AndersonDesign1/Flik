import { Suspense } from "react";
import { VerifyEmailForm } from "@/components/auth/verify-email-form";
import { FlikLoader } from "@/components/brand/flik-loader";

export const metadata = {
  title: "Confirm your email · Flik",
  description: "Check your inbox to confirm your email.",
};

function VerifyEmailLoading() {
  return (
    <div className="flex flex-col items-center gap-4">
      <FlikLoader label="Loading" size={32} />
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<VerifyEmailLoading />}>
      <VerifyEmailForm />
    </Suspense>
  );
}
