"use client";

import {
  BriefcaseIcon as BriefcaseBusiness,
  SignOutIcon as LogOut,
  GearSixIcon as Settings,
  ShieldCheckIcon as ShieldCheck,
  ShoppingBagIcon as ShoppingBag,
  UsersIcon as Users,
} from "@phosphor-icons/react/ssr";
import { useQuery } from "convex/react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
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
import { useCurrentRole, useSession } from "@/hooks/use-auth";
import { authClient } from "@/lib/auth-client";
import { getRolePresentation } from "@/lib/roles";
import { api } from "../../../convex/_generated/api";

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

export function ProfileMenu() {
  const pathname = usePathname();
  const router = useRouter();
  const [isMounted, setIsMounted] = useState(false);
  const { user, isLoading } = useSession();
  const { role, isLoading: isRoleLoading } = useCurrentRole();
  const workspaceAccess = useQuery(
    api.platform.getWorkspaceAccess,
    user ? {} : "skip"
  );

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const handleLogout = async () => {
    await authClient.signOut();
    router.push("/");
    router.refresh();
  };

  if (isLoading || !isMounted) {
    return <div className="bg-muted size-8 animate-pulse rounded-full" />;
  }

  if (!user) {
    return null;
  }

  const initials = getInitials(user.name);
  const rolePresentation = getRolePresentation(role);
  const settingsHref = pathname.startsWith("/dashboard")
    ? "/dashboard/settings"
    : "/account/settings";

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <button
          className="from-primary-violet to-secondary-magenta ring-offset-background hover:ring-ring focus-visible:ring-ring relative flex size-8 items-center justify-center rounded-full bg-gradient-to-br text-xs font-semibold text-white transition-all hover:ring-2 hover:ring-offset-2 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
          type="button"
        >
          <Avatar className="size-8">
            <AvatarImage
              alt={user.name ?? "Unnamed User"}
              src={user.image ?? undefined}
            />
            <AvatarFallback className="from-primary-violet to-secondary-magenta bg-gradient-to-br text-white">
              {initials}
            </AvatarFallback>
          </Avatar>
          <span className="sr-only">Open user menu</span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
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
          <Link href="/account">
            <ShoppingBag className="size-4" />
            Your purchases
          </Link>
        </DropdownMenuItem>
        {workspaceAccess?.canAccessSeller ? (
          <DropdownMenuItem asChild className="cursor-pointer gap-2">
            <Link href="/dashboard">
              <BriefcaseBusiness className="size-4" />
              Seller Workspace
            </Link>
          </DropdownMenuItem>
        ) : null}
        {workspaceAccess?.canAccessStaff ? (
          <DropdownMenuItem asChild className="cursor-pointer gap-2">
            <Link href="/staff">
              <Users className="size-4" />
              Staff Panel
            </Link>
          </DropdownMenuItem>
        ) : null}
        {workspaceAccess?.canAccessSuperAdmin ? (
          <DropdownMenuItem asChild className="cursor-pointer gap-2">
            <Link href="/super-admin">
              <ShieldCheck className="size-4" />
              Super Admin
            </Link>
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild className="cursor-pointer gap-2">
          <Link href={settingsHref}>
            <AnimatedIcon className="size-4" icon={Settings} movement="turn" />
            Settings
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
