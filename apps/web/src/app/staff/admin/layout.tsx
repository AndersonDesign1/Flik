import { UnauthorizedView } from "@/components/admin/unauthorized-view";
import { fetchAuthQuery } from "@/lib/auth-server";
import { api } from "../../../../convex/_generated/api";

/**
 * Admin pages sit inside the staff workspace and its shell; this layout only
 * keeps them to super admins. The staff layout has already checked sign-in.
 */
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const role = await fetchAuthQuery(api.profiles.getRole);
  if (role !== "super_admin") {
    return <UnauthorizedView isAuthenticated />;
  }
  return children;
}
