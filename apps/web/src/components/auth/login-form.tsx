"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { OAuthButtons } from "@/components/auth/oauth-buttons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { authClient } from "@/lib/auth-client";
import { afterSignInPath } from "@/lib/workspaces";

export function LoginForm() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const lastLoginMethod = authClient.getLastUsedLoginMethod();

  const getLoginErrorMessage = (message?: string) => {
    if (!message) {
      return "We couldn't log you in. Try again in a moment.";
    }

    if (message.toLowerCase().includes("user not found")) {
      return "We couldn't find an account for this email. Sign up first.";
    }

    return message;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const result = await authClient.signIn.email({
        email: email.trim(),
        password,
      });

      if (result.error) {
        if (result.error.status === 403) {
          toast.error("Confirm your email first");
          router.push(
            `/verify-email?email=${encodeURIComponent(email.trim())}`
          );
          return;
        }
        toast.error(getLoginErrorMessage(result.error.message));
        return;
      }

      router.push(
        afterSignInPath(
          new URLSearchParams(window.location.search).get("redirect")
        )
      );
    } catch {
      toast.error("Something went wrong on our side. Try again in a moment.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1 text-center">
        <h1 className="text-foreground text-title-1 text-balance">
          Welcome back
        </h1>
        <p className="text-muted-foreground text-sm">
          Log in to buy, sell or manage Flik.
        </p>
      </div>

      <OAuthButtons isLoading={isLoading} />

      <div className="relative flex items-center justify-center">
        <div className="absolute inset-0 flex items-center">
          <div className="border-border w-full border-t" />
        </div>
        <span className="bg-card text-muted-foreground relative px-4 text-sm">
          or continue with email
        </span>
      </div>

      <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
        <div className="flex flex-col gap-2">
          <Label htmlFor="email">Email</Label>
          <Input
            autoComplete="email"
            className="h-11"
            id="email"
            name="email"
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            required
            spellCheck={false}
            type="email"
            value={email}
          />
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <Link
              className="text-muted-foreground hover:text-link text-sm font-medium transition-colors"
              href="/forgot-password"
            >
              Forgot password?
            </Link>
          </div>
          <PasswordInput
            autoComplete="current-password"
            className="h-11"
            id="password"
            name="password"
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password…"
            required
            value={password}
          />
          {lastLoginMethod === "email" ? (
            <p className="text-muted-foreground text-xs">
              Last logged in with email.
            </p>
          ) : null}
        </div>

        <Button
          className="bg-primary hover:bg-primary-hover text-primary-foreground h-11 w-full shadow-sm"
          disabled={isLoading}
          type="submit"
        >
          {isLoading ? (
            <div className="flex items-center gap-2">
              <span className="size-4 animate-spin rounded-full border-2 border-current/20 border-t-current" />
              Logging in…
            </div>
          ) : (
            "Log in"
          )}
        </Button>
      </form>

      <p className="text-muted-foreground text-center text-sm">
        Don't have an account?{" "}
        <Link className="text-link font-medium hover:underline" href="/signup">
          Sign up
        </Link>
      </p>
    </div>
  );
}
