"use client";

import {
  PackageIcon as Box,
  ChartLineUpIcon as ChartLineUp,
  FlagIcon as Flag,
  SquaresFourIcon as LayoutGrid,
  ShieldCheckIcon as ShieldCheck,
  StorefrontIcon as Store,
  UserListIcon as UserList,
  UsersIcon as Users,
} from "@phosphor-icons/react/ssr";
import { useQuery } from "convex/react";
import { WorkspaceSidebar } from "@/components/shared/workspace-sidebar";
import { api } from "../../../convex/_generated/api";

const STAFF_GROUP = {
  label: "Staff",
  items: [
    { href: "/staff", label: "Overview", icon: LayoutGrid },
    { href: "/staff/moderation", label: "Moderation", icon: Flag },
    { href: "/staff/users", label: "Users", icon: Users },
    { href: "/staff/sellers", label: "Sellers", icon: Store },
    { href: "/staff/products", label: "Products", icon: Box },
  ],
};

const ADMIN_GROUP = {
  label: "Admin",
  items: [
    { href: "/staff/admin", label: "Platform", icon: ChartLineUp },
    { href: "/staff/admin/people", label: "People", icon: UserList },
    { href: "/staff/admin/admins", label: "Internal team", icon: ShieldCheck },
    { href: "/staff/admin/sellers", label: "All stores", icon: Store },
  ],
};

export function StaffSidebar() {
  const access = useQuery(api.platform.getWorkspaceAccess);
  const groups =
    access?.role === "super_admin" ? [STAFF_GROUP, ADMIN_GROUP] : [STAFF_GROUP];
  return <WorkspaceSidebar groups={groups} workspace="staff" />;
}
