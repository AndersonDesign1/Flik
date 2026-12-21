"use client";

import {
  CaretUpDownIcon as CaretUpDown,
  SignOutIcon as LogOut,
  GearSixIcon as Settings,
} from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatedIcon } from "@/components/ui/animated-icon";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SidebarMenuButton } from "@/components/ui/sidebar";
import { useCurrentRole, useSession } from "@/hooks/use-auth";
import { authClient } from "@/lib/auth-client";
import { getRolePresentation } from "@/lib/roles";

function getInitials(name?: string | null): string {
  if (!name) {
    return "U";
  }

  return name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

/**
 * The signed-in person and their menu. In the sidebar it's a full row at
 * the bottom with name and role; in a top bar it's just the avatar.
 */
export function ProfileMenu({
  placement = "topbar",
}: {
  placement?: "sidebar" | "topbar";
}) {
  const router = useRouter();
  const [isMounted, setIsMounted] = useState(false);
  const { user, isLoading } = useSession();
  const { role, isLoading: isRoleLoading } = useCurrentRole();

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const handleLogout = async () => {
    await authClient.signOut();
    router.push("/");
    router.refresh();
  };

  if (isLoading || !isMounted) {
    return placement === "sidebar" ? (
      <div className="flex h-12 items-center gap-2 px-2">
        <div className="bg-muted size-8 animate-pulse rounded-full" />
        <div className="bg-muted h-3 w-24 animate-pulse rounded" />
      </div>
    ) : (
      <div className="bg-muted size-8 animate-pulse rounded-full" />
    );
  }

  if (!user) {
    return null;
  }

  const initials = getInitials(user.name);
  const rolePresentation = getRolePresentation(role);
  const avatar = (
    <Avatar className="size-8">
      <AvatarImage
        alt={user.name ?? "Unnamed User"}
        src={user.image ?? undefined}
      />
      <AvatarFallback className="bg-brand text-brand-foreground text-xs font-semibold">
        {initials}
      </AvatarFallback>
    </Avatar>
  );

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        {placement === "sidebar" ? (
          <SidebarMenuButton size="lg" tooltip={user.name ?? "Your account"}>
            {avatar}
            <span className="flex min-w-0 flex-1 flex-col text-start leading-tight">
              <span className="truncate text-sm font-medium">
                {user.name ?? "Unnamed User"}
              </span>
              <span className="text-muted-foreground truncate text-xs">
                {user.email}
              </span>
            </span>
            <CaretUpDown aria-hidden className="text-muted-foreground size-4" />
            <span className="sr-only">Open user menu</span>
          </SidebarMenuButton>
        ) : (
          <button
            className="ring-offset-background hover:ring-ring focus-visible:ring-ring relative flex size-8 items-center justify-center rounded-full transition-shadow hover:ring-2 hover:ring-offset-2 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
            type="button"
          >
            {avatar}
            <span className="sr-only">Open user menu</span>
          </button>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align={placement === "sidebar" ? "start" : "end"}
        className="w-56"
        side={placement === "sidebar" ? "top" : "bottom"}
      >
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm leading-none font-medium">
                {user.name ?? "Unnamed User"}
              </p>
              {!isRoleLoading && (
                <Badge
                  className="rounded-full px-2 py-0 text-[10px] tracking-[0.14em] uppercase"
                  variant={rolePresentation.badgeVariant}
                >
                  {rolePresentation.shortLabel}
                </Badge>
              )}
            </div>
            <p className="text-muted-foreground text-xs leading-none">
              {user.email}
            </p>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild className="cursor-pointer gap-2">
          <Link href="/settings">
            <AnimatedIcon className="size-4" icon={Settings} movement="turn" />
            Account settings
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="text-destructive focus:text-destructive cursor-pointer gap-2"
          onClick={handleLogout}
        >
          <LogOut className="size-4" />
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
