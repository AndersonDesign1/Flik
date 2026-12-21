"use client";

import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import {
  CaretUpDownIcon as CaretUpDown,
  CheckIcon as Check,
  CrownSimpleIcon as Crown,
  ShieldCheckIcon as ShieldCheck,
  ShoppingBagIcon as ShoppingBag,
  StorefrontIcon as Storefront,
} from "@phosphor-icons/react/ssr";
import { useQuery } from "convex/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { IconTile } from "@/components/ui/icon-tile";
import { SidebarMenuButton } from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { useSession } from "@/hooks/use-auth";
import type { TileTone } from "@/lib/product-kind";
import type { WorkspaceId } from "@/lib/workspaces";
import {
  ADMIN_HOME,
  currentEntry,
  switcherEntries,
  WORKSPACE_HOME,
} from "@/lib/workspaces";
import { api } from "../../../convex/_generated/api";

/** The workspaces, plus the admin area inside staff for super admins. */
type SwitcherEntry = WorkspaceId | "admin";

const ENTRY_META: Record<
  SwitcherEntry,
  { href: string; icon: PhosphorIcon; label: string; tone: TileTone }
> = {
  buy: {
    href: WORKSPACE_HOME.buy,
    icon: ShoppingBag,
    label: "Buying",
    tone: "blue",
  },
  sell: {
    href: WORKSPACE_HOME.sell,
    icon: Storefront,
    label: "Selling",
    tone: "violet",
  },
  staff: {
    href: WORKSPACE_HOME.staff,
    icon: ShieldCheck,
    label: "Staff",
    tone: "green",
  },
  admin: {
    href: ADMIN_HOME,
    icon: Crown,
    label: "Super admin",
    tone: "orange",
  },
};

interface WorkspaceSwitcherProps {
  /** The workspace on screen, or null on shared pages like settings. */
  current: WorkspaceId | null;
  onNavigate?: () => void;
}

/** Sidebar control for moving between buying, selling, staff and admin. */
export function WorkspaceSwitcher({
  current,
  onNavigate,
}: WorkspaceSwitcherProps) {
  const pathname = usePathname();
  const access = useQuery(api.platform.getWorkspaceAccess);
  const { user } = useSession();
  const entries = access ? switcherEntries(access) : [];
  const here = currentEntry(current, pathname);
  const meta = ENTRY_META[here ?? "buy"];
  const storeName = here === "sell" ? access?.storeName : undefined;
  const canStartSelling = access ? !entries.includes("sell") : false;
  // In selling the store leads, shown with its owner's photo.
  const heading = storeName ?? (here ? meta.label : "Settings");
  const subline = storeName ? meta.label : undefined;
  // Until access loads, selling doesn't know its store name yet, so hold a
  // placeholder rather than flash "Selling" and then swap it out.
  const loadingStore = here === "sell" && access === undefined;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <SidebarMenuButton
          aria-label={`Workspace: ${here ? meta.label : "Settings"}. Switch workspace`}
          size="lg"
          tooltip="Switch workspace"
          variant="raised"
        >
          {loadingStore ? (
            <Skeleton aria-hidden className="size-8" />
          ) : null}
          {!loadingStore && storeName ? (
            <Avatar aria-hidden shape="square" size="sm">
              {user?.image ? <AvatarImage alt="" src={user.image} /> : null}
              <AvatarFallback tone="brand">
                {storeName.trim().charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
          ) : null}
          {loadingStore || storeName ? null : (
            <IconTile icon={meta.icon} tone={meta.tone} />
          )}
          <span className="flex min-w-0 flex-1 flex-col text-start leading-tight">
            {loadingStore ? (
              <Skeleton aria-hidden className="h-3.5 w-24" />
            ) : (
              <span className="truncate text-sm font-medium">{heading}</span>
            )}
            {subline ? (
              <span className="text-muted-foreground truncate text-xs">
                {subline}
              </span>
            ) : null}
          </span>
          <CaretUpDown aria-hidden className="text-muted-foreground size-4" />
        </SidebarMenuButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-60">
        <DropdownMenuLabel>Switch to</DropdownMenuLabel>
        {entries.map((id) => {
          const item = ENTRY_META[id];
          return (
            <DropdownMenuItem asChild className="gap-2" key={id}>
              <Link href={item.href} onClick={onNavigate}>
                <item.icon aria-hidden className="size-4" />
                <span className="flex-1">{item.label}</span>
                {id === here ? (
                  <Check aria-label="Current" className="size-4" />
                ) : null}
              </Link>
            </DropdownMenuItem>
          );
        })}
        {canStartSelling ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild className="gap-2">
              <Link href="/sell/start" onClick={onNavigate}>
                <Storefront aria-hidden className="size-4" />
                Start selling
              </Link>
            </DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
