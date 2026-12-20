"use client";

import { WarningIcon as AlertTriangle } from "@phosphor-icons/react/ssr";
import { REGEXP_ONLY_DIGITS } from "input-otp";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { useSession } from "@/hooks/use-auth";
import { authClient } from "@/lib/auth-client";

function getResendButtonText(isResending: boolean, resendCooldown: number) {
  if (isResending) {
    return "Sending…";
  }
  if (resendCooldown > 0) {
    return `Resend (${resendCooldown}s)`;
  }
  return "Resend";
}

export function VerifyEmailForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams.get("email") ?? "";

  const { user, isLoading: isSessionLoading } = useSession();

  const [value, setValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (resendCooldown > 0) {
      const timer = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [resendCooldown]);

  // Security check: if user is authenticated, validate email matches session
  const isEmailMismatch = user && email && user.email !== email;

  const handleSendOTP = async () => {
    if (!email || isEmailMismatch || resendCooldown > 0) {
      return;
    }

    setIsResending(true);
    try {
      const result = await authClient.emailOtp.sendVerificationOtp({
        email,
        type: "email-verification",
      });

      if (result.error) {
        toast.error(
          result.error.message ??
            "We couldn't send your code. Try again in a moment."
        );
        return;
      }

      toast.success("Code sent");
      setResendCooldown(60);
    } catch {
      toast.error("We couldn't send your code. Try again in a moment.");
    } finally {
      setIsResending(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (value.length !== 6 || !email || isEmailMismatch) {
      return;
    }

    setIsLoading(true);
    try {
      // Use emailOtp.verifyEmail for email verification (not signIn.emailOtp which is for passwordless login)
      const result = await authClient.emailOtp.verifyEmail({
        email,
        otp: value,
      });

      if (result.error) {
        toast.error(
          result.error.message ??
            "That code isn't right. Check it and try again."
        );
        return;
      }

      toast.success("Email confirmed");
      router.push("/onboarding");
    } catch {
      toast.error("We couldn't check your code. Try again in a moment.");
    } finally {
      setIsLoading(false);
    }
  };

  // Loading state while checking session
  if (isSessionLoading) {
    return (
      <div className="flex flex-col items-center gap-4 py-8">
        <span className="border-primary-violet/20 border-t-primary-violet size-8 animate-spin rounded-full border-4" />
        <p className="text-muted-foreground text-sm">Loading…</p>
      </div>
    );
  }

  // Security: Show error if authenticated user tries to verify different email
  if (isEmailMismatch) {
    return (
      <div className="flex flex-col gap-6 text-center">
        <div className="flex justify-center">
          <div className="bg-error-red/10 flex size-16 items-center justify-center rounded-full">
            <AlertTriangle className="text-error-red size-8" />
          </div>
        </div>
        <h1 className="text-foreground text-2xl font-semibold">Wrong email</h1>
        <p className="text-muted-foreground text-sm">
          You're logged in as{" "}
          <span className="text-foreground font-medium">{user.email}</span> but
          trying to confirm{" "}
          <span className="text-foreground font-medium">{email}</span>.
        </p>
        <div className="flex flex-col gap-3">
          <Button asChild className="h-11 w-full">
            <Link href="/dashboard">Go to your dashboard</Link>
          </Button>
          <Button
            className="h-11 w-full"
            onClick={() => router.push(`/verify-email?email=${user.email}`)}
            variant="outline"
          >
            Confirm {user.email}
          </Button>
        </div>
      </div>
    );
  }

  if (!email) {
    return (
      <div className="flex flex-col gap-6 text-center">
        <h1 className="text-foreground text-2xl font-semibold">
          Sign up first
        </h1>
        <p className="text-muted-foreground text-sm">
          Sign up first, then confirm your email.
        </p>
        <Button asChild className="h-11 w-full">
          <Link href="/signup">Sign up</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1 text-center">
        <h1 className="text-foreground text-2xl font-semibold">
          Confirm your email
        </h1>
        <p className="text-muted-foreground text-sm">
          We've sent a 6-digit code to
          <br />
          <span className="text-foreground font-medium">{email}</span>
        </p>
      </div>

      <form className="flex flex-col gap-6" onSubmit={handleSubmit}>
        <div className="flex justify-center">
          <InputOTP
            disabled={isLoading}
            maxLength={6}
            onChange={(val) => setValue(val)}
            pattern={REGEXP_ONLY_DIGITS}
            value={value}
          >
            <InputOTPGroup>
              <InputOTPSlot className="size-12 text-lg" index={0} />
              <InputOTPSlot className="size-12 text-lg" index={1} />
              <InputOTPSlot className="size-12 text-lg" index={2} />
              <InputOTPSlot className="size-12 text-lg" index={3} />
              <InputOTPSlot className="size-12 text-lg" index={4} />
              <InputOTPSlot className="size-12 text-lg" index={5} />
            </InputOTPGroup>
          </InputOTP>
        </div>

        <Button
          className="bg-primary-violet shadow-primary-violet/25 hover:bg-primary-violet-700 h-11 w-full text-white shadow-md"
          disabled={isLoading || value.length !== 6}
          type="submit"
        >
          {isLoading ? (
            <div className="flex items-center gap-2">
              <span className="size-4 animate-spin rounded-full border-2 border-white/20 border-t-white" />
              Confirming…
            </div>
          ) : (
            "Confirm email"
          )}
        </Button>
      </form>

      <div className="text-center">
        <p className="text-muted-foreground text-sm">
          Didn't receive the code?{" "}
          <button
            className="text-primary-violet font-medium hover:underline disabled:opacity-50"
            disabled={isResending || resendCooldown > 0}
            onClick={handleSendOTP}
            type="button"
          >
            {getResendButtonText(isResending, resendCooldown)}
          </button>
        </p>
      </div>

      <p className="text-muted-foreground text-center text-sm">
        Wrong email?{" "}
        <Link
          className="text-primary-violet font-medium hover:underline"
          href="/signup"
        >
          Sign up again
        </Link>
      </p>
    </div>
  );
}
