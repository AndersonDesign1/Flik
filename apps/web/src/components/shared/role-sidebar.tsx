"use client";

import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Badge } from "@/components/ui/badge";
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
} from "@/components/ui/sidebar";
import { useCurrentRole } from "@/hooks/use-auth";
import { getRolePresentation } from "@/lib/roles";

export interface NavItem {
  href: string;
  icon: PhosphorIcon;
  label: string;
}

export interface RoleSidebarProps {
  footerItems?: NavItem[];
  navItems: NavItem[];
  title: string;
  titleShort: string;
}

const EMPTY_NAV_ITEMS: NavItem[] = [];

export function RoleSidebar({
  title,
  titleShort,
  navItems,
  footerItems = EMPTY_NAV_ITEMS,
}: RoleSidebarProps) {
  const pathname = usePathname();
  const { role, isLoading } = useCurrentRole();
  const rolePresentation = getRolePresentation(role);

  return (
    <Sidebar variant="inset">
      <SidebarHeader className="border-sidebar-border/30 border-b px-4 py-3">
        <Link
          className="text-foreground flex items-center gap-2.5 font-semibold tracking-tight transition-all duration-200 hover:opacity-80"
          href="/"
        >
          <div className="bg-brand text-brand-foreground flex size-7 items-center justify-center rounded-lg">
            <span className="text-xs font-bold">{titleShort}</span>
          </div>
          <div className="flex min-w-0 flex-col gap-1 group-data-[collapsible=icon]:hidden">
            <span className="text-sm font-semibold">{title}</span>
            {isLoading ? (
              <div className="bg-muted h-5 w-16 animate-pulse rounded-full" />
            ) : (
              <Badge
                className="w-fit rounded-full px-2 py-0 text-[10px] tracking-[0.14em] uppercase"
                variant={rolePresentation.badgeVariant}
              >
                {rolePresentation.label}
              </Badge>
            )}
          </div>
        </Link>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Menu</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton
                    asChild
                    isActive={pathname === item.href}
                    tooltip={item.label}
                  >
                    <Link href={item.href}>
                      <item.icon />
                      <span>{item.label}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      {footerItems.length > 0 && (
        <SidebarFooter className="border-sidebar-border/30 border-t">
          <SidebarGroup className="p-0">
            <SidebarGroupContent>
              <SidebarMenu>
                {footerItems.map((item) => (
                  <SidebarMenuItem key={item.label}>
                    <SidebarMenuButton
                      asChild
                      isActive={pathname === item.href}
                      tooltip={item.label}
                    >
                      <Link href={item.href}>
                        <item.icon />
                        <span>{item.label}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarFooter>
      )}
    </Sidebar>
  );
}
