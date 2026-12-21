"use client";

import { GithubLogoIcon, GoogleLogoIcon } from "@phosphor-icons/react/ssr";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { afterSignInPath } from "@/lib/workspaces";

/**
 * Social sign-in lands on onboarding, which sends people who've finished it
 * on to the page that asked for sign-in, carried here as `redirect`.
 */
function socialCallbackURL() {
  const next = afterSignInPath(
    new URLSearchParams(window.location.search).get("redirect")
  );
  return next === "/workspace"
    ? "/onboarding"
    : `/onboarding?redirect=${encodeURIComponent(next)}`;
}

interface OAuthButtonsProps {
  isLoading?: boolean;
}

export function OAuthButtons({ isLoading }: OAuthButtonsProps) {
  const lastLoginMethod = authClient.getLastUsedLoginMethod();

  const handleGoogleSignIn = async () => {
    try {
      await authClient.signIn.social({
        provider: "google",
        callbackURL: socialCallbackURL(),
      });
    } catch {
      toast.error("We couldn't log you in with Google. Try again in a moment.");
    }
  };

  const handleGitHubSignIn = async () => {
    try {
      await authClient.signIn.social({
        provider: "github",
        callbackURL: socialCallbackURL(),
      });
    } catch {
      toast.error("We couldn't log you in with GitHub. Try again in a moment.");
    }
  };

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <Button
        className="border-border bg-card text-foreground hover:bg-muted h-11 gap-2"
        disabled={isLoading}
        onClick={handleGoogleSignIn}
        type="button"
        variant="outline"
      >
        {isLoading ? (
          <span className="border-foreground/20 border-t-foreground size-4 animate-spin rounded-full border-2" />
        ) : (
          <GoogleLogoIcon className="size-4" weight="bold" />
        )}
        Google
        {lastLoginMethod === "google" ? (
          <Badge className="ml-auto" variant="secondary">
            Last
          </Badge>
        ) : null}
      </Button>
      <Button
        className="border-border bg-card text-foreground hover:bg-muted h-11 gap-2"
        disabled={isLoading}
        onClick={handleGitHubSignIn}
        type="button"
        variant="outline"
      >
        {isLoading ? (
          <span className="border-foreground/20 border-t-foreground size-4 animate-spin rounded-full border-2" />
        ) : (
          <GithubLogoIcon className="size-4" weight="fill" />
        )}
        GitHub
        {lastLoginMethod === "github" ? (
          <Badge className="ml-auto" variant="secondary">
            Last
          </Badge>
        ) : null}
      </Button>
    </div>
  );
}
