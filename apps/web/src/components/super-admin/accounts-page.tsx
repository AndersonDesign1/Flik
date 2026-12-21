"use client";

import { LockKeyIcon as Lock } from "@phosphor-icons/react/ssr";
import { AuthAdminConsole } from "@/components/super-admin/auth-admin-console";
import { EmptyState } from "@/components/ui/empty-state";
import { useSession } from "@/hooks/use-auth";
import { isDemoEmail } from "@/lib/demo";

/**
 * Sign-in accounts: ban, reset, impersonate. These act on real accounts, so
 * the demo never loads them; the server refuses them for demo sessions too.
 */
export function AccountsPage() {
  const { isLoading, user } = useSession();
  if (isLoading) {
    return null;
  }
  if (isDemoEmail(user?.email)) {
    return (
      <EmptyState
        description="These tools change real sign-in accounts, so they’re off in the demo. People and roles in the rest of admin still work."
        icon={Lock}
        title="Account tools are off in the demo"
      />
    );
  }
  return <AuthAdminConsole />;
}
