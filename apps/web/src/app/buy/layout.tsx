import { redirect } from "next/navigation";
import { AccountSidebar } from "@/components/account/account-sidebar";
import { DashboardShell } from "@/components/shared/dashboard-shell";
import { fetchAuthQuery, isAuthenticated } from "@/lib/auth-server";
import { api } from "../../../convex/_generated/api";

const BUY_TITLES = {
  "/buy": "Overview",
  "/buy/discover": "Discover",
  "/buy/purchases": "Purchases",
  "/buy/library": "Library",
  "/buy/wishlist": "Wishlist",
  "/sell/start": "Start selling",
};

export default async function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Server-side authentication check
  const authenticated = await isAuthenticated();

  if (!authenticated) {
    redirect("/login?redirect=/buy");
  }

  // Defense-in-depth: verify email is confirmed
  const user = await fetchAuthQuery(api.users.getCurrentUser);
  if (user && !user.emailVerified) {
    redirect(`/verify-email?email=${encodeURIComponent(user.email)}`);
  }

  return (
    <DashboardShell
      pageTitles={BUY_TITLES}
      searchRole="user"
      sidebar={<AccountSidebar />}
      title="Buying"
    >
      {children}
    </DashboardShell>
  );
}
