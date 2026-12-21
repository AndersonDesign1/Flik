"use client";

import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import {
  CaretUpDownIcon as CaretUpDown,
  CheckIcon as Check,
  ShieldCheckIcon as ShieldCheck,
  ShoppingBagIcon as ShoppingBag,
  StorefrontIcon as Storefront,
} from "@phosphor-icons/react/ssr";
import { useQuery } from "convex/react";
import Link from "next/link";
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
import type { TileTone } from "@/lib/product-kind";
import type { WorkspaceId } from "@/lib/workspaces";
import { availableWorkspaces, WORKSPACE_HOME } from "@/lib/workspaces";
import { api } from "../../../convex/_generated/api";

const WORKSPACE_META: Record<
  WorkspaceId,
  { icon: PhosphorIcon; label: string; tone: TileTone }
> = {
  buy: { icon: ShoppingBag, label: "Buying", tone: "blue" },
  sell: { icon: Storefront, label: "Selling", tone: "violet" },
  staff: { icon: ShieldCheck, label: "Staff", tone: "green" },
};

interface WorkspaceSwitcherProps {
  /** The workspace on screen, or null on shared pages like settings. */
  current: WorkspaceId | null;
  onNavigate?: () => void;
}

/** Sidebar control for moving between buying, selling and staff. */
export function WorkspaceSwitcher({
  current,
  onNavigate,
}: WorkspaceSwitcherProps) {
  const access = useQuery(api.platform.getWorkspaceAccess);
  const open = access ? availableWorkspaces(access) : [];
  const showing = current ?? "buy";
  const meta = WORKSPACE_META[showing];
  let detail: string | undefined;
  if (showing === "sell") {
    detail = access?.storeName;
  } else if (showing === "staff" && access?.role === "super_admin") {
    detail = "Admin access";
  }
  const canStartSelling = access ? !open.includes("sell") : false;
  // In selling the store leads and the workspace sits under it.
  const storeLeads = showing === "sell" && current !== null && !!detail;
  let heading = current ? meta.label : "Settings";
  let subline = current ? detail : undefined;
  if (storeLeads) {
    heading = detail ?? heading;
    subline = meta.label;
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <SidebarMenuButton
          aria-label={`Workspace: ${current ? meta.label : "Settings"}. Switch workspace`}
          size="lg"
          tooltip="Switch workspace"
          variant="raised"
        >
          {showing === "sell" && detail ? (
            <span
              aria-hidden
              className="bg-brand text-brand-foreground flex size-8 shrink-0 items-center justify-center rounded-md text-sm font-semibold"
            >
              {detail.trim().charAt(0).toUpperCase()}
            </span>
          ) : (
            <IconTile icon={meta.icon} tone={meta.tone} />
          )}
          <span className="flex min-w-0 flex-1 flex-col text-start leading-tight">
            <span className="truncate text-sm font-medium">{heading}</span>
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
        {open.map((id) => {
          const item = WORKSPACE_META[id];
          return (
            <DropdownMenuItem asChild className="gap-2" key={id}>
              <Link href={WORKSPACE_HOME[id]} onClick={onNavigate}>
                <item.icon aria-hidden className="size-4" />
                <span className="flex-1">{item.label}</span>
                {id === current ? (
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
