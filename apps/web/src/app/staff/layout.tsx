import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/shared/dashboard-shell";
import { NoAccess } from "@/components/staff/no-access";
import { StaffSidebar } from "@/components/staff/staff-sidebar";
import { fetchAuthQuery, isAuthenticated } from "@/lib/auth-server";
import { api } from "../../../convex/_generated/api";

const STAFF_TITLES = {
  "/staff": "Overview",
  "/staff/moderation": "Moderation",
  "/staff/users": "Users",
  "/staff/sellers": "Sellers",
  "/staff/products": "Products",
  "/staff/admin": "Platform",
  "/staff/admin/people": "People",
  "/staff/admin/admins": "Accounts",
};

export default async function StaffLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Server-side authentication check
  const authenticated = await isAuthenticated();

  if (!authenticated) {
    redirect("/login?redirect=/staff");
  }

  // Defense-in-depth: verify email is confirmed
  const user = await fetchAuthQuery(api.users.getCurrentUser);
  if (user && !user.emailVerified) {
    redirect(`/verify-email?email=${encodeURIComponent(user.email)}`);
  }

  // Server-side role check via Convex
  const role = await fetchAuthQuery(api.profiles.getRole);

  // Staff and super admin roles can access
  if (role !== "staff" && role !== "super_admin") {
    return <NoAccess area="staff" />;
  }

  return (
    <DashboardShell
      crumb="Flik staff"
      pageTitles={STAFF_TITLES}
      searchRole={role === "super_admin" ? "super_admin" : "staff"}
      sidebar={<StaffSidebar />}
      title="Staff"
    >
      {children}
    </DashboardShell>
  );
}
