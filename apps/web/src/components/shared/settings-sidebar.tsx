"use client";

import { SETTINGS_NAV } from "@/components/shared/workspace-nav";
import { WorkspaceSidebar } from "@/components/shared/workspace-sidebar";

export function SettingsSidebar() {
  return <WorkspaceSidebar groups={SETTINGS_NAV} workspace={null} />;
}
