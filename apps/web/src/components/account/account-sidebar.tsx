"use client";

import { BUY_NAV } from "@/components/shared/workspace-nav";
import { WorkspaceSidebar } from "@/components/shared/workspace-sidebar";

export function AccountSidebar() {
  return <WorkspaceSidebar groups={BUY_NAV} workspace="buy" />;
}
