"use client";

import {
  CreditCardIcon as CreditCard,
  QuestionIcon as HelpCircle,
  SquaresFourIcon as LayoutDashboard,
  SignOutIcon as LogOut,
  ListIcon as Menu,
  GearSixIcon as Settings,
  UserIcon as User,
} from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { FlikLogo } from "@/components/brand/flik-logo";
import { CartButton } from "@/components/cart/cart-button";
import { AnimatedIcon } from "@/components/ui/animated-icon";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useSession } from "@/hooks/use-auth";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

const LINKS = [
  { href: "/categories", label: "Browse", also: ["/search", "/products"] },
  { href: "/features", label: "Features" },
  { href: "/your-store", label: "Store layouts" },
  { href: "/your-dashboard", label: "Dashboard tour" },
  { href: "/pricing", label: "Pricing" },
];

type SessionUser = NonNullable<ReturnType<typeof useSession>["user"]>;

function isCurrent(pathname: string, { href, also = [] }: (typeof LINKS)[0]) {
  return [href, ...also].some(
    (base) => pathname === base || pathname.startsWith(`${base}/`)
  );
}

function UserAvatar({ user }: { user: SessionUser }) {
  return (
    <Avatar className="size-9">
      <AvatarImage alt="" src={user.image ?? undefined} />
      <AvatarFallback className="bg-brand-soft text-brand-soft-foreground text-caption">
        {getInitials(user.name)}
      </AvatarFallback>
    </Avatar>
  );
}

function AccountMenu({
  onLogout,
  user,
}: {
  onLogout: () => void;
  user: SessionUser;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          aria-label="Open account menu"
          className="rounded-full"
          size="icon"
          variant="ghost"
        >
          <UserAvatar user={user} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col gap-1">
            <p className="text-sm leading-none font-medium">{user.name}</p>
            <p className="text-muted-foreground text-xs leading-none">
              {user.email}
            </p>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild className="cursor-pointer gap-2">
          <Link href="/sell">
            <LayoutDashboard className="size-4" />
            Dashboard
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className="cursor-pointer gap-2">
          <Link href="/settings">
            <User className="size-4" />
            Profile
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className="cursor-pointer gap-2">
          <Link href="/settings/billing">
            <CreditCard className="size-4" />
            Billing
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className="cursor-pointer gap-2">
          <Link href="/sell/settings">
            <AnimatedIcon className="size-4" icon={Settings} movement="turn" />
            Settings
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className="cursor-pointer gap-2">
          <Link href="/sell/help">
            <HelpCircle className="size-4" />
            Help and support
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="text-destructive focus:text-destructive cursor-pointer gap-2"
          onClick={onLogout}
        >
          <LogOut className="size-4" />
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Phones and tablets: the label unfolds from the top, over the page. */
function MobileMenu({
  onLogout,
  pathname,
  user,
}: {
  onLogout: () => void;
  pathname: string;
  user: SessionUser | null;
}) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <Sheet onOpenChange={setOpen} open={open}>
      <SheetTrigger asChild>
        <Button
          aria-label="Open menu"
          className="size-11 lg:hidden"
          size="icon"
          variant="ghost"
        >
          <Menu />
        </Button>
      </SheetTrigger>
      <SheetContent
        className="max-h-dvh overflow-y-auto px-5 pt-3.5"
        side="top"
        srTitle="Menu"
      >
        <Link
          className="text-foreground flex min-h-11 items-center self-start"
          href="/"
          onClick={close}
        >
          <FlikLogo height={24} />
        </Link>
        <nav aria-label="Main">
          <ul className="flex flex-col">
            {LINKS.map((link) => {
              const current = isCurrent(pathname, link);
              return (
                <li key={link.href}>
                  <Link
                    aria-current={current ? "page" : undefined}
                    className={cn(
                      "font-display text-display-md flex min-h-14 items-center",
                      current ? "text-link" : "text-foreground"
                    )}
                    href={link.href}
                    onClick={close}
                  >
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        {user ? (
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <UserAvatar user={user} />
              <div className="min-w-0">
                <p className="text-label truncate">{user.name}</p>
                <p className="text-caption text-muted-foreground truncate">
                  {user.email}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Button asChild size="lg">
                <Link href="/sell" onClick={close}>
                  Dashboard
                </Link>
              </Button>
              <SheetClose asChild>
                <Button onClick={onLogout} size="lg" variant="outline">
                  Log out
                </Button>
              </SheetClose>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <Button asChild size="lg" variant="outline">
              <Link href="/login" onClick={close}>
                Log in
              </Link>
            </Button>
            <Button asChild size="lg">
              <Link href="/signup" onClick={close}>
                Start selling
              </Link>
            </Button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

/**
 * The shop’s front label: one solid card that floats over whatever colour the
 * page is. It ends 64px from the top, which sticky sections rely on.
 */
export function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  // Signed-out actions show until a session arrives, so the bar never opens
  // on placeholders and the main action works before any script does.
  const { user } = useSession();

  const handleLogout = async () => {
    await authClient.signOut();
    router.push("/");
    router.refresh();
  };

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 px-2 pt-2 sm:px-4">
      <div className="bg-card border-border pointer-events-auto mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 rounded-xl border ps-3 pe-1.5 shadow-sm md:ps-4 md:pe-2.5 lg:grid lg:grid-cols-[1fr_auto_1fr]">
        <Link
          className="text-foreground flex min-h-11 items-center justify-self-start"
          href="/"
        >
          <FlikLogo height={24} />
        </Link>

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {LINKS.map((link) => {
              const current = isCurrent(pathname, link);
              return (
                <li key={link.href}>
                  <Button
                    asChild
                    className="px-3"
                    variant={current ? "secondary" : "ghost"}
                  >
                    <Link
                      aria-current={current ? "page" : undefined}
                      href={link.href}
                    >
                      {link.label}
                    </Link>
                  </Button>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex items-center gap-1 justify-self-end md:gap-2">
          <CartButton />
          {user ? (
            <AccountMenu onLogout={handleLogout} user={user} />
          ) : (
            <>
              <Button asChild className="hidden px-3 md:flex" variant="ghost">
                <Link href="/login">Log in</Link>
              </Button>
              <Button asChild className="h-10 md:h-9">
                <Link href="/signup">Start selling</Link>
              </Button>
            </>
          )}
          <MobileMenu onLogout={handleLogout} pathname={pathname} user={user} />
        </div>
      </div>
    </header>
  );
}
