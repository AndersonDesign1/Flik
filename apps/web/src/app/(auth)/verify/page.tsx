import { OTPVerificationForm } from "@/components/auth/otp-verification-form";

export const metadata = {
  title: "Confirm your email · Flik",
  description: "Enter the code we sent to your email.",
};

export default function VerifyPage() {
  return <OTPVerificationForm />;
}
