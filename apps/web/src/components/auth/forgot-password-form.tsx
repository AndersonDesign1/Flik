"use client";

import { ArrowLeftIcon as ArrowLeft } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import {
  CodeField,
  FormHead,
  SubmitButton,
} from "@/components/auth/form-parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";

type Step = "email" | "otp" | "password";

// Keep the pre-OTP error generic so a provider error (e.g. "user not found")
// can't be used to probe whether an account exists.
const GENERIC_SEND_CODE_ERROR =
  "We couldn’t send a code. Try again in a moment.";

export function ForgotPasswordForm() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSendOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const normalizedEmail = email.trim().toLowerCase();
      const result = await authClient.forgetPassword.emailOtp({
        email: normalizedEmail,
      });

      if (result.error) {
        toast.error(GENERIC_SEND_CODE_ERROR);
        return;
      }

      toast.success("If an account exists, we’ve sent a code");
      setStep("otp");
    } catch {
      toast.error("We couldn’t send a code. Try again in a moment.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOTP = (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.length !== 6) {
      return;
    }

    setStep("password");
  };

  const handleResendOTP = async () => {
    setIsLoading(true);

    try {
      const normalizedEmail = email.trim().toLowerCase();
      const result = await authClient.forgetPassword.emailOtp({
        email: normalizedEmail,
      });

      if (result.error) {
        toast.error(GENERIC_SEND_CODE_ERROR);
        return;
      }

      toast.success("If an account exists, we’ve sent a new code");
      setOtp("");
    } catch {
      toast.error("We couldn’t send a new code. Try again in a moment.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      toast.error("Passwords don’t match");
      return;
    }

    if (password.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }

    setIsLoading(true);

    try {
      const result = await authClient.emailOtp.resetPassword({
        email: email.trim(),
        otp,
        password,
      });

      if (result.error) {
        toast.error(
          result.error.message ??
            "We couldn’t reset your password. Try again in a moment."
        );
        return;
      }

      toast.success("Password reset");
      router.push("/login");
    } catch {
      toast.error("We couldn’t reset your password. Try again in a moment.");
    } finally {
      setIsLoading(false);
    }
  };

  // Step 1: Email input
  if (step === "email") {
    return (
      <div className="flex flex-col gap-6">
        <FormHead title="Forgot password?">
          We’ll email you a 6-digit code.
        </FormHead>

        <form className="flex flex-col gap-4" onSubmit={handleSendOTP}>
          <div className="flex flex-col gap-2">
            <Label htmlFor="email">Email</Label>
            <Input
              autoComplete="email"
              id="email"
              name="email"
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com…"
              required
              spellCheck={false}
              type="email"
              value={email}
            />
          </div>

          <SubmitButton busy="Sending…" isBusy={isLoading}>
            Send code
          </SubmitButton>
        </form>

        <Button asChild className="-ms-4 self-start" variant="ghost">
          <Link href="/login">
            <ArrowLeft />
            Back to log in
          </Link>
        </Button>
      </div>
    );
  }

  // Step 2: OTP input
  if (step === "otp") {
    return (
      <div className="flex flex-col gap-6" data-found>
        <FormHead title="Enter your code">
          We’ve sent a 6-digit code to{" "}
          <span className="text-foreground font-medium">{email}</span>
        </FormHead>

        <form className="flex flex-col gap-6" onSubmit={handleVerifyOTP}>
          <CodeField disabled={isLoading} onChange={setOtp} value={otp} />

          <SubmitButton
            busy="Verifying…"
            disabled={otp.length !== 6}
            isBusy={isLoading}
          >
            Continue
          </SubmitButton>
        </form>

        <Button
          className="w-full"
          disabled={isLoading}
          onClick={handleResendOTP}
          size="lg"
          type="button"
          variant="outline"
        >
          Resend code
        </Button>

        <Button
          className="self-start"
          onClick={() => setStep("email")}
          type="button"
          variant="ghost"
        >
          <ArrowLeft />
          Back
        </Button>
      </div>
    );
  }

  // Step 3: New password
  return (
    <div className="flex flex-col gap-6" data-found>
      <FormHead title="Set new password">
        Your new password must be at least 8 characters.
      </FormHead>

      <form className="flex flex-col gap-4" onSubmit={handleResetPassword}>
        <div className="flex flex-col gap-2">
          <Label htmlFor="password">New password</Label>
          <Input
            autoComplete="new-password"
            id="password"
            name="password"
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Create a password…"
            required
            type="password"
            value={password}
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="confirmPassword">Confirm password</Label>
          <Input
            autoComplete="new-password"
            id="confirmPassword"
            name="confirmPassword"
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Confirm your password…"
            required
            type="password"
            value={confirmPassword}
          />
        </div>

        <SubmitButton busy="Resetting…" isBusy={isLoading}>
          Reset password
        </SubmitButton>
      </form>

      <Button
        className="self-start"
        onClick={() => setStep("otp")}
        type="button"
        variant="ghost"
      >
        <ArrowLeft />
        Back
      </Button>
    </div>
  );
}
