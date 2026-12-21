"use client";

import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FlikLogo, FlikMark } from "@/components/brand/flik-logo";
import { WorkspaceSwitcher } from "@/components/shared/workspace-switcher";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import type { WorkspaceId } from "@/lib/workspaces";

export interface WorkspaceNavItem {
  href: string;
  icon: PhosphorIcon;
  label: string;
}

export interface WorkspaceNavGroup {
  items: WorkspaceNavItem[];
  label: string;
}

interface WorkspaceSidebarProps {
  footerItems?: WorkspaceNavItem[];
  groups: WorkspaceNavGroup[];
  workspace: WorkspaceId | null;
}

/**
 * The one nav link to light up: the longest one the path sits on or under,
 * so Products stays lit while editing a product and Home doesn't join it.
 */
export function activeHrefFor(pathname: string, hrefs: string[]) {
  let best: string | null = null;
  for (const href of hrefs) {
    const matches = pathname === href || pathname.startsWith(`${href}/`);
    if (matches && (best === null || href.length > best.length)) {
      best = href;
    }
  }
  return best;
}

const EMPTY_ITEMS: WorkspaceNavItem[] = [];

/** One sidebar for every workspace: logo, switcher, the area's nav, footer. */
export function WorkspaceSidebar({
  footerItems = EMPTY_ITEMS,
  groups,
  workspace,
}: WorkspaceSidebarProps) {
  const pathname = usePathname();
  const { isMobile, setOpenMobile } = useSidebar();
  const activeHref = activeHrefFor(pathname, [
    ...groups.flatMap((group) => group.items.map((item) => item.href)),
    ...footerItems.map((item) => item.href),
  ]);

  const handleNavigate = () => {
    if (isMobile) {
      setOpenMobile(false);
    }
  };

  const renderItems = (items: WorkspaceNavItem[]) =>
    items.map((item) => (
      <SidebarMenuItem key={item.href}>
        <SidebarMenuButton
          asChild
          isActive={item.href === activeHref}
          tooltip={item.label}
        >
          <Link href={item.href} onClick={handleNavigate}>
            <item.icon />
            <span>{item.label}</span>
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>
    ));

  return (
    <Sidebar variant="inset">
      <SidebarHeader className="border-border gap-3 border-b px-2 py-3">
        <Link
          className="text-foreground flex min-h-8 items-center px-2 transition-opacity duration-200 hover:opacity-80"
          href="/"
          onClick={handleNavigate}
        >
          <FlikLogo
            className="group-data-[collapsible=icon]:hidden"
            height={20}
          />
          <FlikMark
            className="hidden group-data-[collapsible=icon]:block"
            label="Flik"
            size={28}
          />
        </Link>
        <SidebarMenu>
          <SidebarMenuItem>
            <WorkspaceSwitcher
              current={workspace}
              onNavigate={handleNavigate}
            />
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        {groups.map((group) => (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>{renderItems(group.items)}</SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      {footerItems.length > 0 ? (
        <SidebarFooter className="border-border border-t">
          <SidebarGroup className="p-0">
            <SidebarGroupContent>
              <SidebarMenu>{renderItems(footerItems)}</SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarFooter>
      ) : null}
    </Sidebar>
  );
}
