"use client";

import { useQuery } from "convex/react";
import { ADMIN_NAV, STAFF_NAV } from "@/components/shared/workspace-nav";
import { WorkspaceSidebar } from "@/components/shared/workspace-sidebar";
import { api } from "../../../convex/_generated/api";

export function StaffSidebar() {
  const access = useQuery(api.platform.getWorkspaceAccess);
  const groups =
    access?.role === "super_admin" ? [STAFF_NAV, ADMIN_NAV] : [STAFF_NAV];
  return <WorkspaceSidebar groups={groups} workspace="staff" />;
}
