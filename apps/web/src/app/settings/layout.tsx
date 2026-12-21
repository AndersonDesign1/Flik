import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/shared/dashboard-shell";
import { SettingsSidebar } from "@/components/shared/settings-sidebar";
import { fetchAuthQuery, isAuthenticated } from "@/lib/auth-server";
import { api } from "../../../convex/_generated/api";

const SETTINGS_TITLES = {
  "/settings": "Profile",
  "/settings/notifications": "Notifications",
  "/settings/billing": "Billing",
};

/** Account settings, the same page whichever workspace you came from. */
export default async function SettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!(await isAuthenticated())) {
    redirect("/login?redirect=/settings");
  }

  const user = await fetchAuthQuery(api.users.getCurrentUser);
  if (user && !user.emailVerified) {
    redirect(`/verify-email?email=${encodeURIComponent(user.email)}`);
  }

  return (
    <DashboardShell
      pageTitles={SETTINGS_TITLES}
      searchRole="user"
      sidebar={<SettingsSidebar />}
      title="Settings"
    >
      {children}
    </DashboardShell>
  );
}
