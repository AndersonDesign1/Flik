import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";

export const metadata = {
  title: "Reset your password · Flik",
  description: "Reset your Flik password.",
};

export default function ForgotPasswordPage() {
  return <ForgotPasswordForm />;
}
