"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { authClient } from "@/lib/auth-client";

export function ImpersonationBanner() {
  const router = useRouter();
  const { data } = authClient.useSession();
  const [isStopping, setIsStopping] = useState(false);
  const session = data?.session as { impersonatedBy?: string } | undefined;

  if (!session?.impersonatedBy) {
    return null;
  }

  const stopImpersonating = async () => {
    if (isStopping) {
      return;
    }

    setIsStopping(true);
    try {
      const result = await authClient.admin.stopImpersonating();

      if (result.error) {
        toast.error(
          result.error.message || "We couldn’t stop impersonating. Try again."
        );
        return;
      }

      toast.success("Returned to your admin session");
      router.refresh();
    } finally {
      setIsStopping(false);
    }
  };

  return (
    <div className="border-warning/30 bg-warning-subtle text-warning sticky top-0 z-50 flex items-center justify-between gap-3 border-b px-4 py-2 text-sm">
      <span className="font-medium">
        You are impersonating another account.
      </span>
      <Button
        aria-busy={isStopping}
        disabled={isStopping}
        onClick={stopImpersonating}
        size="sm"
        variant="outline"
      >
        {isStopping ? <Spinner /> : null}
        Stop
      </Button>
    </div>
  );
}
