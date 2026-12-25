import { redirect } from "next/navigation";
import { DashboardSidebar } from "@/components/dashboard/sidebar";
import { SellTopActions } from "@/components/sell/sell-top-actions";
import { DashboardShell } from "@/components/shared/dashboard-shell";
import type { Ground } from "@/components/shared/page-ground";
import { fetchAuthQuery, isAuthenticated } from "@/lib/auth-server";
import { canAccessSellerWorkspace } from "@/lib/workspaces";
import { api } from "../../../../convex/_generated/api";

const SELLER_GROUNDS: Record<string, Ground> = {
  "/sell": "pink",
  "/sell/live": "blue",
  "/sell/products": "peach",
  "/sell/customers": "pink",
  "/sell/payouts": "sun",
  "/sell/analytics": "blue",
  "/sell/notifications": "sun",
  "/sell/settings": "sand",
  "/sell/help": "sand",
  "/sell/feedback": "sand",
};

const SELF_OPENING = ["/sell", "/sell/live"];

const SELLER_TITLES = {
  "/sell": "Overview",
  "/sell/live": "Live",
  "/sell/notifications": "Notifications",
  "/sell/products": "Products",
  "/sell/products/new": "New product",
  "/sell/analytics": "Analytics",
  "/sell/customers": "Customers",
  "/sell/payouts": "Payouts",
  "/sell/settings": "Store settings",
  "/sell/help": "Help centre",
  "/sell/feedback": "Feedback",
};

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const authenticated = await isAuthenticated();

  if (!authenticated) {
    redirect("/login?redirect=/sell");
  }

  // Defense-in-depth: verify email is confirmed
  const user = await fetchAuthQuery(api.users.getCurrentUser);
  if (user && !user.emailVerified) {
    redirect(`/verify-email?email=${encodeURIComponent(user.email)}`);
  }

  const profile = await fetchAuthQuery(api.profiles.getProfile);
  const myStore = await fetchAuthQuery(api.stores.getMyStore);

  if (!profile?.onboardingCompleted) {
    redirect("/onboarding");
  }

  if (!canAccessSellerWorkspace(profile.userType)) {
    redirect("/sell/start");
  }

  if (!myStore) {
    redirect("/sell/start");
  }

  return (
    <DashboardShell
      actions={<SellTopActions storeSlug={myStore.slug} />}
      grounds={SELLER_GROUNDS}
      pageTitles={SELLER_TITLES}
      searchRole="seller"
      selfOpening={SELF_OPENING}
      sidebar={<DashboardSidebar />}
      title="Selling"
    >
      {children}
    </DashboardShell>
  );
}
