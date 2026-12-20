"use client";

import { ShoppingCartIcon as ShoppingCart } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { NotificationDropdown } from "@/components/dashboard/notification-dropdown";
import { ProfileMenu } from "@/components/dashboard/profile-menu";
import type { SearchRole } from "@/components/shared/command-palette";
import { CommandPalette } from "@/components/shared/command-palette";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { CartProvider, useCart } from "@/contexts/cart-context";
import { NotificationsProvider } from "@/contexts/notifications-context";
import { useCurrentRole } from "@/hooks/use-auth";
import { getRolePresentation } from "@/lib/roles";

function CartButton() {
  const { totalItems } = useCart();

  return (
    <Button asChild className="relative" size="icon" variant="ghost">
      <Link href="/cart">
        <ShoppingCart className="h-5 w-5" />
        {totalItems > 0 && (
          <span className="bg-primary text-primary-foreground absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full text-xs font-medium">
            {totalItems > 9 ? "9+" : String(totalItems)}
          </span>
        )}
      </Link>
    </Button>
  );
}

interface DashboardShellProps {
  children: ReactNode;
  /**
   * Header titles by route, longest match first, so each page names
   * itself ("Payouts") instead of the whole area ("Dashboard").
   */
  pageTitles?: Record<string, string>;
  searchRole?: SearchRole;
  sidebar: ReactNode;
  title: string;
}

/** The title for the longest route in `titles` that `pathname` sits under. */
export function titleFor(
  pathname: string,
  fallback: string,
  titles?: Record<string, string>
) {
  if (!titles) {
    return fallback;
  }
  const [match] = Object.keys(titles)
    .filter((route) => pathname === route || pathname.startsWith(`${route}/`))
    .sort((a, b) => b.length - a.length);
  return match ? (titles[match] ?? fallback) : fallback;
}

function DashboardContent({
  children,
  pageTitles,
  sidebar,
  title,
  searchRole = "seller",
}: DashboardShellProps) {
  const isUser = searchRole === "user";
  const pathname = usePathname();
  const { role, isLoading: isRoleLoading } = useCurrentRole();
  const rolePresentation = getRolePresentation(role);
  // Staff and admins see their role; a seller's "User" badge said nothing.
  const showRoleBadge = searchRole !== "user" && role !== "user";

  return (
    <NotificationsProvider>
      <SidebarProvider>
        {sidebar}
        <SidebarInset>
          <header className="border-border/30 bg-surface-1 flex h-14 items-center justify-between border-b px-4">
            <div className="flex items-center gap-2">
              <SidebarTrigger className="-ml-1" />
              <div className="flex items-center gap-2">
                <h1 className="text-foreground text-base font-semibold">
                  {titleFor(pathname, title, pageTitles)}
                </h1>
                {showRoleBadge && !isRoleLoading && (
                  <Badge
                    className="rounded-full px-2 py-0 text-[10px] tracking-[0.14em] uppercase"
                    variant={rolePresentation.badgeVariant}
                  >
                    {rolePresentation.label}
                  </Badge>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <CommandPalette searchRole={searchRole} />
              {isUser && (
                <>
                  <Link
                    className="text-muted-foreground hover:text-foreground text-sm font-medium"
                    href="/categories"
                  >
                    Explore
                  </Link>
                  <CartButton />
                </>
              )}
              <NotificationDropdown />
              <ProfileMenu />
            </div>
          </header>

          <div className="flex-1 overflow-y-auto p-6">
            <div className="mx-auto w-full max-w-[1400px]">{children}</div>
          </div>
        </SidebarInset>
      </SidebarProvider>
    </NotificationsProvider>
  );
}

export function DashboardShell(props: DashboardShellProps) {
  // Only wrap with CartProvider for user role
  if (props.searchRole === "user") {
    return (
      <CartProvider>
        <DashboardContent {...props} />
      </CartProvider>
    );
  }

  return <DashboardContent {...props} />;
}
