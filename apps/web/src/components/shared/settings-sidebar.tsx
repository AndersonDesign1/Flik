"use client";

import { SETTINGS_NAV } from "@/components/shared/workspace-nav";
import { WorkspaceSidebar } from "@/components/shared/workspace-sidebar";

/** Account settings, with a link back to the workspace you came from. */
export function SettingsSidebar({
  back,
}: {
  back: { href: string; label: string };
}) {
  return (
    <WorkspaceSidebar back={back} groups={SETTINGS_NAV} workspace={null} />
  );
}
