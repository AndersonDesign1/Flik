import { redirect } from "next/navigation";
import { DashboardModeProvider } from "@/components/dashboard/dashboard-mode-context";
import { DemoModeBanner } from "@/components/dashboard/demo-mode-banner";
import { DashboardSidebar } from "@/components/dashboard/sidebar";
import { SellTopActions } from "@/components/sell/sell-top-actions";
import { DashboardShell } from "@/components/shared/dashboard-shell";
import { fetchAuthQuery, isAuthenticated } from "@/lib/auth-server";
import { getViewerDashboardMode } from "@/lib/dashboard-mode";
import { canAccessSellerWorkspace } from "@/lib/workspaces";
import { api } from "../../../../convex/_generated/api";

const SELLER_TITLES = {
  "/sell": "Overview",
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

  const dashboardMode = await getViewerDashboardMode();

  return (
    <DashboardShell
      actions={<SellTopActions storeSlug={myStore.slug} />}
      crumb={myStore.name}
      pageTitles={SELLER_TITLES}
      searchRole="seller"
      sidebar={<DashboardSidebar />}
      title="Selling"
    >
      <div className="space-y-4">
        <DemoModeBanner mode={dashboardMode} />
        <DashboardModeProvider mode={dashboardMode}>
          {children}
        </DashboardModeProvider>
      </div>
    </DashboardShell>
  );
}
