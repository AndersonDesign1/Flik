"use client";

import { SELL_FOOTER, SELL_NAV } from "@/components/shared/workspace-nav";
import { WorkspaceSidebar } from "@/components/shared/workspace-sidebar";

export function DashboardSidebar() {
  return (
    <WorkspaceSidebar
      footerItems={SELL_FOOTER}
      groups={SELL_NAV}
      workspace="sell"
    />
  );
}
