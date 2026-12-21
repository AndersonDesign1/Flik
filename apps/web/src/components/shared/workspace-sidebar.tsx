"use client";

import { ArrowLeftIcon as ArrowLeft } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FlikLogo, FlikMark } from "@/components/brand/flik-logo";
import { ProfileMenu } from "@/components/dashboard/profile-menu";
import type {
  WorkspaceNavGroup,
  WorkspaceNavItem,
} from "@/components/shared/workspace-nav";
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

interface WorkspaceSidebarProps {
  /** For areas outside the workspaces: a link back, in place of the switcher. */
  back?: { href: string; label: string };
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

const GROUP_LABEL =
  "text-overline text-muted-foreground font-mono tracking-[0.08em] uppercase";

/** One sidebar for every workspace: logo, switcher, the area's nav, footer. */
export function WorkspaceSidebar({
  back,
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
            <item.icon weight={item.href === activeHref ? "fill" : "regular"} />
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
            {back ? (
              <SidebarMenuButton asChild tooltip={back.label}>
                <Link href={back.href} onClick={handleNavigate}>
                  <ArrowLeft aria-hidden />
                  <span>{back.label}</span>
                </Link>
              </SidebarMenuButton>
            ) : (
              <WorkspaceSwitcher
                current={workspace}
                onNavigate={handleNavigate}
              />
            )}
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        {groups.map((group) => (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel className={GROUP_LABEL}>
              {group.label}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>{renderItems(group.items)}</SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter className="border-border gap-2 border-t">
        {footerItems.length > 0 ? (
          <SidebarGroup className="p-0">
            <SidebarGroupContent>
              <SidebarMenu>{renderItems(footerItems)}</SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ) : null}
        <SidebarMenu>
          <SidebarMenuItem>
            <ProfileMenu placement="sidebar" />
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
