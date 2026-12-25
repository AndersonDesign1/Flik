"use client";

import { useConvexAuth } from "convex/react";
import Link from "next/link";
import { FeedbackForm } from "@/components/sell/feedback-form";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

/** The feedback form for anyone signed in, with or without a store. */
export function PublicFeedback() {
  const { isAuthenticated, isLoading } = useConvexAuth();
  if (isLoading) {
    return <Skeleton className="h-96 w-full max-w-2xl" />;
  }
  if (isAuthenticated) {
    return <FeedbackForm />;
  }
  return (
    <Card className="max-w-2xl">
      <div className="flex flex-col items-start gap-5">
        <div className="flex flex-col gap-2">
          <h2 className="text-title-2 text-balance">Log in to send a note</h2>
          <p className="text-body text-muted-foreground text-pretty">
            Any Flik account works. You don’t need a store.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button asChild>
            <Link href="/login?redirect=/feedback">Log in</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/signup">Sign up</Link>
          </Button>
        </div>
      </div>
    </Card>
  );
}
