"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  CodeField,
  FormHead,
  SubmitButton,
} from "@/components/auth/form-parts";
import { FlikLoader } from "@/components/brand/flik-loader";
import { Button } from "@/components/ui/button";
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
            "We couldn’t send your code. Try again in a moment."
        );
        return;
      }

      toast.success("Code sent");
      setResendCooldown(60);
    } catch {
      toast.error("We couldn’t send your code. Try again in a moment.");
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
            "That code isn’t right. Check it and try again."
        );
        return;
      }

      toast.success("Email confirmed");
      router.push("/onboarding");
    } catch {
      toast.error("We couldn’t check your code. Try again in a moment.");
    } finally {
      setIsLoading(false);
    }
  };

  // Loading state while checking session
  if (isSessionLoading) {
    return (
      <div className="flex flex-col items-center gap-4 py-8">
        <FlikLoader label="Loading" size={32} />
      </div>
    );
  }

  // Security: Show error if authenticated user tries to verify different email
  if (isEmailMismatch) {
    return (
      <div className="flex flex-col gap-6">
        <FormHead title="Wrong email">
          You’re logged in as{" "}
          <span className="text-foreground font-medium">{user.email}</span> but
          trying to confirm{" "}
          <span className="text-foreground font-medium">{email}</span>.
        </FormHead>
        <div className="flex flex-col gap-3">
          <Button asChild className="w-full" size="lg">
            <Link href="/workspace">Continue to Flik</Link>
          </Button>
          <Button asChild className="w-full" size="lg" variant="outline">
            <Link
              href={`/verify-email?email=${encodeURIComponent(user.email)}`}
            >
              Confirm {user.email}
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  if (!email) {
    return (
      <div className="flex flex-col gap-6">
        <FormHead title="Sign up first">
          Sign up first, then confirm your email.
        </FormHead>
        <Button asChild className="w-full" size="lg">
          <Link href="/signup">Sign up</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <FormHead title="Confirm your email">
        We’ve sent a 6-digit code to{" "}
        <span className="text-foreground font-medium">{email}</span>
      </FormHead>

      <form className="flex flex-col gap-6" onSubmit={handleSubmit}>
        <CodeField disabled={isLoading} onChange={setValue} value={value} />

        <SubmitButton
          busy="Confirming…"
          disabled={value.length !== 6}
          isBusy={isLoading}
        >
          Confirm email
        </SubmitButton>
      </form>

      <p className="text-body-sm text-muted-foreground text-pretty">
        Didn’t receive the code?{" "}
        <Button
          disabled={isResending || resendCooldown > 0}
          onClick={handleSendOTP}
          size="sm"
          type="button"
          variant="link"
        >
          {getResendButtonText(isResending, resendCooldown)}
        </Button>
      </p>

      <p className="text-body-sm text-muted-foreground text-pretty">
        Wrong email?{" "}
        <Link className="text-link font-medium hover:underline" href="/signup">
          Sign up again
        </Link>
      </p>
    </div>
  );
}
