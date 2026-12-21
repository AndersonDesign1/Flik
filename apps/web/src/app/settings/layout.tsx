import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { DashboardModeProvider } from "@/components/dashboard/dashboard-mode-context";
import { DashboardShell } from "@/components/shared/dashboard-shell";
import { SettingsSidebar } from "@/components/shared/settings-sidebar";
import { fetchAuthQuery, isAuthenticated } from "@/lib/auth-server";
import { getViewerDashboardMode } from "@/lib/dashboard-mode";
import {
  resolveWorkspace,
  settingsBackLink,
  WORKSPACE_COOKIE,
} from "@/lib/workspaces";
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

  // Billing reads the data mode; real accounts get "empty", never samples.
  const dashboardMode = await getViewerDashboardMode();
  // The cookie names the last workspace visited, even one this person
  // can't open, so check it against their access first.
  const [access, jar] = await Promise.all([
    fetchAuthQuery(api.platform.getWorkspaceAccess),
    cookies(),
  ]);
  const last = jar.get(WORKSPACE_COOKIE)?.value;
  const back = settingsBackLink(
    access ? resolveWorkspace(last, access) : undefined
  );

  return (
    <DashboardShell
      pageTitles={SETTINGS_TITLES}
      searchRole="user"
      sidebar={<SettingsSidebar back={back} />}
      title="Settings"
    >
      <DashboardModeProvider mode={dashboardMode}>
        {children}
      </DashboardModeProvider>
    </DashboardShell>
  );
}
