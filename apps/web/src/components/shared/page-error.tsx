"use client";

import { WarningCircleIcon as WarningCircle } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { reloadForStaleDeploy } from "@/lib/stale-deploy";

/**
 * What a page shows when it throws. An error from a deploy still rolling
 * out reloads the page once instead, since a fresh load clears it.
 */
export function PageError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [reloading, setReloading] = useState(false);

  useEffect(() => {
    if (reloadForStaleDeploy(error)) {
      setReloading(true);
      return;
    }
    console.error(error);
  }, [error]);

  if (reloading) {
    return (
      <p
        className="text-body-sm text-muted-foreground p-10 text-center text-pretty"
        role="status"
      >
        Loading the latest version of Flik…
      </p>
    );
  }

  return (
    <div className="mx-auto flex min-h-[60vh] w-full max-w-lg items-center px-4 py-10">
      <EmptyState
        action={
          <>
            <Button className="min-h-11 sm:min-h-9" onClick={reset}>
              Try again
            </Button>
            <Button asChild className="min-h-11 sm:min-h-9" variant="quiet">
              <Link href="/workspace">Go to your dashboard</Link>
            </Button>
          </>
        }
        className="w-full"
        description="Something went wrong while loading it. Try again, and if it keeps happening, go back to your dashboard."
        headingLevel={1}
        icon={WarningCircle}
        title="This page didn’t load"
      />
    </div>
  );
}
