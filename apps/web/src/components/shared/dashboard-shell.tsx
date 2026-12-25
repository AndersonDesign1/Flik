"use client";

import { ShoppingCartIcon as ShoppingCart } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useState } from "react";
import { NotificationDropdown } from "@/components/dashboard/notification-dropdown";
import { SaleMoment } from "@/components/dashboard/sale-moment";
import { BandAsideContext } from "@/components/shared/band-aside";
import type { SearchRole } from "@/components/shared/command-palette";
import { CommandPalette } from "@/components/shared/command-palette";
import { DemoBanner } from "@/components/shared/demo-banner";
import type { Ground } from "@/components/shared/page-ground";
import { GROUNDS, matchRoute } from "@/components/shared/page-ground";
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
import { cn } from "@/lib/utils";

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
          <span className="bg-primary text-primary-foreground absolute -inset-e-1 -top-1 flex size-5 items-center justify-center rounded-full text-xs font-medium">
            {totalItems > 9 ? "9+" : String(totalItems)}
          </span>
        )}
      </Link>
    </Button>
  );
}

interface DashboardShellProps {
  /** The area's own actions, right of the bell: one primary at most. */
  actions?: ReactNode;
  children: ReactNode;
  /** The colour at the top of each page, by route, longest match first. */
  grounds?: Record<string, Ground>;
  /**
   * Titles by route, longest match first, so each page names itself
   * ("Payouts") instead of the whole area ("Dashboard").
   */
  pageTitles?: Record<string, string>;
  searchRole?: SearchRole;
  /** Pages that open with a scene of their own, edge to edge, title included. */
  selfOpening?: string[];
  sidebar: ReactNode;
  title: string;
}

/** The title for the longest route in `titles` that `pathname` sits under. */
export function titleFor(
  pathname: string,
  fallback: string,
  titles?: Record<string, string>
) {
  return (titles && matchRoute(pathname, titles)) ?? fallback;
}

const NO_GROUNDS: Record<string, Ground> = {};
const NO_PAGES: string[] = [];

/** Staff and admins see their role; a seller's "User" badge said nothing. */
function RoleBadge() {
  const { role, isLoading } = useCurrentRole();
  if (isLoading || role === "user") {
    return null;
  }
  const { badgeVariant, label } = getRolePresentation(role);
  return (
    <Badge className="hidden shrink-0 md:inline-flex" variant={badgeVariant}>
      {label}
    </Badge>
  );
}

function DashboardContent({
  actions,
  children,
  grounds = NO_GROUNDS,
  pageTitles,
  selfOpening = NO_PAGES,
  sidebar,
  title,
  searchRole = "seller",
}: DashboardShellProps) {
  const isUser = searchRole === "user";
  const pathname = usePathname();
  const [aside, setAside] = useState<HTMLElement | null>(null);
  const opensItself = selfOpening.includes(pathname);
  const ground = GROUNDS[matchRoute(pathname, grounds) ?? "sand"];

  return (
    <NotificationsProvider>
      <SidebarProvider>
        {sidebar}
        <SidebarInset>
          <header
            className={cn(
              "flex h-16 shrink-0 items-center justify-between gap-2 px-2 sm:gap-3 sm:px-6",
              ground
            )}
          >
            <div className="flex min-w-0 items-center gap-1 sm:gap-2">
              <SidebarTrigger className="size-11 sm:-ms-2 sm:size-9" />
              <CommandPalette searchRole={searchRole} />
              {isUser ? null : <RoleBadge />}
            </div>
            <div className="flex shrink-0 items-center gap-1 sm:gap-2">
              {isUser && (
                <>
                  <Link
                    className="hidden px-2 text-sm font-medium underline-offset-4 hover:underline sm:inline"
                    href="/categories"
                  >
                    Explore
                  </Link>
                  <CartButton />
                </>
              )}
              <NotificationDropdown
                href={
                  searchRole === "seller"
                    ? "/sell/notifications"
                    : "/settings/notifications"
                }
              />
              {actions}
            </div>
          </header>

          {opensItself ? null : (
            <div
              className={cn(
                "flex flex-wrap items-end justify-between gap-x-6 gap-y-4 px-4 pt-4 pb-7 sm:px-8",
                ground
              )}
            >
              <h1 className="font-display text-display-md min-w-0 text-balance">
                {titleFor(pathname, title, pageTitles)}
              </h1>
              <div ref={setAside} />
            </div>
          )}

          <BandAsideContext value={aside}>
            {opensItself ? (
              children
            ) : (
              <div className="flex w-full max-w-400 flex-1 flex-col gap-6 px-4 py-6 sm:p-8">
                <DemoBanner />
                <div>{children}</div>
              </div>
            )}
          </BandAsideContext>
          {searchRole === "seller" ? <SaleMoment /> : null}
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
