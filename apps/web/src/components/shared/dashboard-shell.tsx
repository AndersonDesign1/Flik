"use client";

import { ShoppingCartIcon as ShoppingCart } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { NotificationDropdown } from "@/components/dashboard/notification-dropdown";
import type { SearchRole } from "@/components/shared/command-palette";
import { CommandPalette } from "@/components/shared/command-palette";
import { DemoBanner } from "@/components/shared/demo-banner";
import { RoleInviteClaimer } from "@/components/shared/role-invite-claimer";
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
    <Button
      asChild
      className="relative size-11 sm:size-9"
      size="icon"
      variant="ghost"
    >
      <Link aria-label="Cart" href="/cart">
        <ShoppingCart aria-hidden className="size-5" />
        {totalItems > 0 && (
          <span className="bg-primary text-primary-foreground absolute -top-1 -right-1 flex size-5 items-center justify-center rounded-full text-xs font-medium">
            {totalItems > 9 ? "9+" : String(totalItems)}
          </span>
        )}
      </Link>
    </Button>
  );
}

interface DashboardShellProps {
  /** The area's own actions, right of search: one primary at most. */
  actions?: ReactNode;
  children: ReactNode;
  /** What the breadcrumb starts from, like the store's name. */
  crumb?: string;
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
  actions,
  children,
  crumb,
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
      <RoleInviteClaimer />
      <SidebarProvider>
        {sidebar}
        <SidebarInset>
          <header className="border-border/30 bg-surface-1 flex h-14 items-center justify-between gap-2 border-b ps-2 pe-3 sm:gap-3 sm:px-4">
            <div className="flex min-w-0 items-center gap-2">
              <SidebarTrigger className="size-11 sm:-ml-1 sm:size-7" />
              <div className="flex min-w-0 items-center gap-2">
                <nav aria-label="Breadcrumb" className="min-w-0">
                  <ol className="flex min-w-0 items-center gap-1.5 text-sm">
                    <li className="text-muted-foreground hidden truncate sm:block">
                      {crumb ?? title}
                    </li>
                    <li
                      aria-hidden
                      className="text-muted-foreground hidden sm:block"
                    >
                      /
                    </li>
                    <li className="min-w-0">
                      <h1 className="text-foreground truncate text-sm font-medium">
                        {titleFor(pathname, title, pageTitles)}
                      </h1>
                    </li>
                  </ol>
                </nav>
                {showRoleBadge && !isRoleLoading && (
                  <Badge
                    className="hidden shrink-0 rounded-full px-2 py-0 text-[10px] tracking-[0.14em] uppercase md:inline-flex"
                    variant={rolePresentation.badgeVariant}
                  >
                    {rolePresentation.label}
                  </Badge>
                )}
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1 sm:gap-2">
              <CommandPalette searchRole={searchRole} />
              {isUser && (
                <>
                  <Link
                    className="text-muted-foreground hover:text-foreground hidden text-sm font-medium sm:inline"
                    href="/categories"
                  >
                    Explore
                  </Link>
                  <CartButton />
                </>
              )}
              <NotificationDropdown />
              {actions}
            </div>
          </header>

          <div className="flex-1 overflow-y-auto p-4 sm:p-6">
            <div className="mx-auto flex w-full max-w-350 flex-col gap-4">
              <DemoBanner />
              <div>{children}</div>
            </div>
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
