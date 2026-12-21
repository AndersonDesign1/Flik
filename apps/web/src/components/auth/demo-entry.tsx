"use client";

import { CircleNotchIcon as Loader } from "@phosphor-icons/react/ssr";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

const WHAT_YOU_GET = [
  "A store with a year of sales from about 300 customers",
  "Buying, with past orders and a library of products",
  "Staff and super admin tools over a made-up team",
];

/** One button into the shared demo account. No password needed. */
export function DemoEntry() {
  const [isEntering, setIsEntering] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const enter = async () => {
    setIsEntering(true);
    setError(null);
    const result = await authClient.$fetch("/demo/sign-in", {
      method: "POST",
    });
    if (result.error) {
      setError(
        result.error.message ?? "We couldn’t open the demo. Try again soon."
      );
      setIsEntering(false);
      return;
    }
    // A full load, so every page starts with the demo session.
    window.location.assign("/workspace");
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <p className="text-overline text-muted-foreground font-mono tracking-[0.08em] uppercase">
          Demo
        </p>
        <h1 className="text-title-2 text-balance">
          Try Flik as a busy creator
        </h1>
        <p className="text-body-sm text-muted-foreground text-pretty">
          You’ll sign in as Maya, who runs Northwind Studio. Everything is made
          up and kept apart from real accounts.
        </p>
      </div>
      <ul className="text-body-sm flex list-disc flex-col gap-1 ps-5">
        {WHAT_YOU_GET.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <p className="text-caption text-muted-foreground text-pretty">
        Uploads are off and checkout is pretend. Others use the same demo, so
        what you change may be reset.
      </p>
      <Button
        aria-busy={isEntering}
        disabled={isEntering}
        onClick={enter}
        size="lg"
      >
        {isEntering ? (
          <Loader aria-hidden className="size-4 animate-spin" />
        ) : null}
        Enter the demo
      </Button>
      <p aria-live="polite" className="text-body-sm text-danger empty:hidden">
        {error}
      </p>
    </div>
  );
}
