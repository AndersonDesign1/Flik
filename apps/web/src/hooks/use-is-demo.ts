"use client";

import { useSession } from "@/hooks/use-auth";
import { isDemoEmail } from "@/lib/demo";

/** True when the signed-in account is the shared demo account. */
export function useIsDemo(): boolean {
  const { user } = useSession();
  return isDemoEmail(user?.email);
}
