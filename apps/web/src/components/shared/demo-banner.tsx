"use client";

import { FlaskIcon as Flask } from "@phosphor-icons/react/ssr";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useIsDemo } from "@/hooks/use-is-demo";
import { authClient } from "@/lib/auth-client";

/** Shown on every dashboard page while someone is in the demo. */
export function DemoBanner() {
  const isDemo = useIsDemo();
  const router = useRouter();
  if (!isDemo) {
    return null;
  }

  const leave = async () => {
    await authClient.signOut();
    router.push("/demo");
    router.refresh();
  };

  return (
    <div className="bg-brand-soft text-brand-soft-foreground mb-4 flex flex-wrap items-center gap-3 rounded-xl px-4 py-3">
      <Flask aria-hidden className="size-5 shrink-0" />
      <p className="text-body-sm flex-1 text-pretty">
        You’re in the demo. Everything here is made up and shared, so changes
        may be reset. Uploads are off and checkout is pretend.
      </p>
      <Button onClick={leave} size="sm" variant="outline">
        Leave demo
      </Button>
    </div>
  );
}
