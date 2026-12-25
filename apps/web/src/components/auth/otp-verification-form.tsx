"use client";

import { CircleNotchIcon as Loader } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  CodeField,
  FormHead,
  SubmitButton,
} from "@/components/auth/form-parts";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

function ResendButtonText({
  isResending,
  resendCooldown,
}: {
  isResending: boolean;
  resendCooldown: number;
}) {
  if (isResending) {
    return (
      <span className="inline-flex items-center gap-2">
        <Loader aria-hidden className="animate-spin motion-reduce:hidden" />
        Resending…
      </span>
    );
  }
  if (resendCooldown > 0) {
    return `Resend (${resendCooldown}s)`;
  }
  return "Resend";
}

export function OTPVerificationForm() {
  const router = useRouter();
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (value.length !== 6) {
      return;
    }

    setIsLoading(true);
    try {
      const result = await authClient.twoFactor.verifyOtp({
        code: value,
        trustDevice: true,
      });

      if (result.error) {
        toast.error(
          result.error.message ??
            "That code isn’t right. Check it and try again."
        );
        return;
      }

      toast.success("Code confirmed");
      router.push("/workspace");
    } catch {
      toast.error("We couldn’t check your code. Try again in a moment.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleResend = async () => {
    if (resendCooldown > 0) {
      return;
    }

    setIsResending(true);
    try {
      const result = await authClient.twoFactor.sendOtp();

      if (result.error) {
        toast.error(
          result.error.message ??
            "We couldn’t send a new code. Try again in a moment."
        );
        return;
      }

      toast.success("Code sent");
      setResendCooldown(60);
    } catch {
      toast.error("We couldn’t send a new code. Try again in a moment.");
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <FormHead title="Check your email">
        We’ve sent a 6-digit code to your email. Enter it below to continue.
      </FormHead>

      <form className="flex flex-col gap-6" onSubmit={handleSubmit}>
        <CodeField disabled={isLoading} onChange={setValue} value={value} />

        <SubmitButton
          busy="Verifying…"
          disabled={value.length !== 6}
          isBusy={isLoading}
        >
          Verify
        </SubmitButton>
      </form>

      <p className="text-body-sm text-muted-foreground text-pretty">
        Didn’t receive the code?{" "}
        <Button
          disabled={isResending || resendCooldown > 0}
          onClick={handleResend}
          size="sm"
          type="button"
          variant="link"
        >
          <ResendButtonText
            isResending={isResending}
            resendCooldown={resendCooldown}
          />
        </Button>
      </p>

      <p className="text-body-sm text-muted-foreground text-pretty">
        <Link className="text-link font-medium hover:underline" href="/login">
          Back to log in
        </Link>
      </p>
    </div>
  );
}
