"use client";

import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import {
  MagnifyingGlassIcon as Search,
  ShieldCheckIcon as ShieldCheck,
  ShoppingBagIcon as ShoppingBag,
  StorefrontIcon as Storefront,
} from "@phosphor-icons/react/ssr";
import { Command } from "cmdk";
import { useQuery } from "convex/react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import type { WorkspaceNavGroup } from "@/components/shared/workspace-nav";
import {
  ADMIN_NAV,
  BUY_NAV,
  SELL_FOOTER,
  SELL_NAV,
  SETTINGS_NAV,
  STAFF_NAV,
} from "@/components/shared/workspace-nav";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import type { WorkspaceId } from "@/lib/workspaces";
import { availableWorkspaces, WORKSPACE_HOME } from "@/lib/workspaces";
import { api } from "../../../convex/_generated/api";

export type SearchRole = "user" | "seller" | "staff" | "super_admin";

interface CommandPaletteProps {
  searchRole: SearchRole;
}

const SWITCH_TO: Record<WorkspaceId, { icon: PhosphorIcon; label: string }> = {
  buy: { icon: ShoppingBag, label: "Buying" },
  sell: { icon: Storefront, label: "Selling" },
  staff: { icon: ShieldCheck, label: "Staff" },
};

/** The page groups to search from each area. */
export function pageGroupsFor(
  searchRole: SearchRole,
  isSuperAdmin: boolean
): WorkspaceNavGroup[] {
  switch (searchRole) {
    case "seller":
      return [...SELL_NAV, { label: "Store", items: SELL_FOOTER }];
    case "staff":
    case "super_admin":
      return isSuperAdmin ? [STAFF_NAV, ADMIN_NAV] : [STAFF_NAV];
    default:
      return BUY_NAV;
  }
}

/**
 * ⌘K: jump to any page in this workspace, switch workspace or open
 * account settings. It lists real pages only, never sample results.
 */
export function CommandPalette({ searchRole }: CommandPaletteProps) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const access = useQuery(api.platform.getWorkspaceAccess);
  const groups = [
    ...pageGroupsFor(searchRole, access?.role === "super_admin"),
    ...SETTINGS_NAV,
  ];
  const workspaces = access ? availableWorkspaces(access) : [];

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (event.key === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setOpen((value) => !value);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  const go = useCallback(
    (href: string) => {
      setOpen(false);
      router.push(href);
    },
    [router]
  );

  return (
    <>
      <Button
        aria-keyshortcuts="Meta+K Control+K"
        onClick={() => setOpen(true)}
        size="compact"
        variant="outline"
      >
        <Search aria-hidden className="size-4" />
        <span className="sr-only sm:not-sr-only">Search</span>
        <kbd className="text-muted-foreground hidden font-sans md:inline">
          ⌘K
        </kbd>
      </Button>

      <Dialog onOpenChange={setOpen} open={open}>
        <DialogContent className="overflow-hidden p-0 sm:max-w-lg">
          <DialogTitle className="sr-only">Go to a page</DialogTitle>
          <Command label="Go to a page">
            <div className="border-border flex items-center gap-2 border-b px-3">
              <Search
                aria-hidden
                className="text-muted-foreground size-4 shrink-0"
              />
              <Command.Input
                className="placeholder:text-muted-foreground h-12 w-full bg-transparent text-sm outline-none"
                placeholder="Go to a page…"
              />
            </div>
            <Command.List className="max-h-80 overflow-y-auto p-2">
              <Command.Empty className="text-muted-foreground py-6 text-center text-sm">
                No page matches that.
              </Command.Empty>

              {groups.map((group) => (
                <PaletteGroup heading={group.label} key={group.label}>
                  {group.items.map((item) => (
                    <PaletteItem
                      icon={item.icon}
                      key={item.href}
                      label={item.label}
                      onSelect={() => go(item.href)}
                      value={`${group.label} ${item.label}`}
                    />
                  ))}
                </PaletteGroup>
              ))}

              {workspaces.length > 1 ? (
                <PaletteGroup heading="Switch to">
                  {workspaces.map((id) => (
                    <PaletteItem
                      icon={SWITCH_TO[id].icon}
                      key={id}
                      label={SWITCH_TO[id].label}
                      onSelect={() => go(WORKSPACE_HOME[id])}
                      value={`Switch to ${SWITCH_TO[id].label}`}
                    />
                  ))}
                </PaletteGroup>
              ) : null}
            </Command.List>
          </Command>
        </DialogContent>
      </Dialog>
    </>
  );
}

function PaletteGroup({
  children,
  heading,
}: {
  children: React.ReactNode;
  heading: string;
}) {
  return (
    <Command.Group
      className="text-muted-foreground [&_[cmdk-group-heading]]:text-caption [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5"
      heading={heading}
    >
      {children}
    </Command.Group>
  );
}

function PaletteItem({
  icon: Icon,
  label,
  onSelect,
  value,
}: {
  icon: PhosphorIcon;
  label: string;
  onSelect: () => void;
  value: string;
}) {
  return (
    <Command.Item
      className="text-foreground data-[selected=true]:bg-muted flex min-h-10 cursor-pointer items-center gap-2 rounded-md px-2 text-sm outline-none select-none"
      onSelect={onSelect}
      value={value}
    >
      <Icon aria-hidden className="text-muted-foreground size-4" />
      {label}
    </Command.Item>
  );
}
