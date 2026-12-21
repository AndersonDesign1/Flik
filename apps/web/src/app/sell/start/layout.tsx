import { redirect } from "next/navigation";
import { AccountSidebar } from "@/components/account/account-sidebar";
import { DashboardShell } from "@/components/shared/dashboard-shell";
import { fetchAuthQuery, isAuthenticated } from "@/lib/auth-server";
import { api } from "../../../../convex/_generated/api";

/**
 * Opening a store happens before the selling workspace exists, so this page
 * sits beside it, in the buying shell, rather than behind its store check.
 */
export default async function StartSellingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!(await isAuthenticated())) {
    redirect("/login?redirect=/sell/start");
  }

  const user = await fetchAuthQuery(api.users.getCurrentUser);
  if (user && !user.emailVerified) {
    redirect(`/verify-email?email=${encodeURIComponent(user.email)}`);
  }

  return (
    <DashboardShell
      searchRole="user"
      sidebar={<AccountSidebar />}
      title="Start selling"
    >
      {children}
    </DashboardShell>
  );
}
