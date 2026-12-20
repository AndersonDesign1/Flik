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
import { useRouter } from "next/navigation";
import { useState } from "react";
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
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useSession } from "@/hooks/use-auth";
import { authClient } from "@/lib/auth-client";

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export function Navbar() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const { user, isLoading } = useSession();

  const handleLogout = async () => {
    await authClient.signOut();
    router.push("/");
    router.refresh();
  };

  return (
    <nav className="border-border bg-background/80 fixed top-0 right-0 left-0 z-50 h-16 border-b backdrop-blur-lg">
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-6">
        <Link
          className="text-foreground flex items-center gap-2 text-lg font-bold tracking-tight"
          href="/"
        >
          <div className="bg-brand flex size-8 items-center justify-center rounded-lg text-brand-foreground">
            <span className="text-sm font-bold">F</span>
          </div>
          Flik
        </Link>

        <div className="hidden items-center gap-8 md:flex">
          <Link
            className="text-muted-foreground hover:text-foreground text-sm font-medium transition-colors"
            href="/categories"
          >
            Browse
          </Link>
          <Link
            className="text-muted-foreground hover:text-foreground text-sm font-medium transition-colors"
            href="/features"
          >
            Features
          </Link>
          <Link
            className="text-muted-foreground hover:text-foreground text-sm font-medium transition-colors"
            href="/how-it-works"
          >
            How it works
          </Link>

          <Link
            className="text-muted-foreground hover:text-foreground text-sm font-medium transition-colors"
            href="/pricing"
          >
            Pricing
          </Link>
        </div>

        <div className="flex items-center gap-3">
          <CartButton />
          <div className="hidden items-center gap-3 sm:flex">
            {isLoading ? (
              <div className="flex items-center gap-3">
                <div className="bg-muted h-5 w-12 animate-pulse rounded" />
                <div className="bg-muted h-8 w-24 animate-pulse rounded-full" />
              </div>
            ) : null}
            {!isLoading && user && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    className="from-primary-violet to-secondary-magenta ring-offset-background hover:ring-ring focus-visible:ring-ring relative flex size-8 items-center justify-center rounded-full bg-gradient-to-br text-xs font-semibold text-white transition-all hover:ring-2 hover:ring-offset-2 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
                    type="button"
                  >
                    <Avatar className="size-8">
                      <AvatarImage
                        alt={user.name}
                        src={user.image ?? undefined}
                      />
                      <AvatarFallback className="from-primary-violet to-secondary-magenta bg-gradient-to-br text-white">
                        {getInitials(user.name)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="sr-only">Open user menu</span>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col gap-1">
                      <p className="text-sm leading-none font-medium">
                        {user.name}
                      </p>
                      <p className="text-muted-foreground text-xs leading-none">
                        {user.email}
                      </p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild className="cursor-pointer gap-2">
                    <Link href="/dashboard">
                      <LayoutDashboard className="size-4" />
                      Dashboard
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild className="cursor-pointer gap-2">
                    <Link href="/dashboard/profile">
                      <User className="size-4" />
                      Profile
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild className="cursor-pointer gap-2">
                    <Link href="/dashboard/billing">
                      <CreditCard className="size-4" />
                      Billing
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild className="cursor-pointer gap-2">
                    <Link href="/dashboard/settings">
                      <AnimatedIcon
                        className="size-4"
                        icon={Settings}
                        movement="turn"
                      />
                      Settings
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild className="cursor-pointer gap-2">
                    <Link href="/dashboard/help">
                      <HelpCircle className="size-4" />
                      Help & Support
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
            )}
            {!(isLoading || user) && (
              <>
                <Link
                  className="text-muted-foreground hover:text-foreground text-sm font-medium transition-colors"
                  href="/login"
                >
                  Log in
                </Link>
                <Button asChild className="rounded-full px-5" size="sm">
                  <Link href="/signup">Start selling</Link>
                </Button>
              </>
            )}
          </div>

          <div className="sm:hidden">
            <Sheet onOpenChange={setIsOpen} open={isOpen}>
              <SheetTrigger asChild>
                <Button size="icon" variant="ghost">
                  <Menu className="size-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right">
                <SheetHeader>
                  <SheetTitle className="text-left">Menu</SheetTitle>
                </SheetHeader>
                <div className="flex flex-col gap-6 pt-8">
                  <Link
                    className="text-muted-foreground text-lg font-medium"
                    href="/categories"
                    onClick={() => setIsOpen(false)}
                  >
                    Browse
                  </Link>
                  <Link
                    className="text-muted-foreground text-lg font-medium"
                    href="/features"
                    onClick={() => setIsOpen(false)}
                  >
                    Features
                  </Link>
                  <Link
                    className="text-muted-foreground text-lg font-medium"
                    href="/how-it-works"
                    onClick={() => setIsOpen(false)}
                  >
                    How it works
                  </Link>
                  <Link
                    className="text-muted-foreground text-lg font-medium"
                    href="/pricing"
                    onClick={() => setIsOpen(false)}
                  >
                    Pricing
                  </Link>
                  <hr className="border-border" />
                  {user ? (
                    <>
                      <div className="flex items-center gap-3">
                        <Avatar className="size-10">
                          <AvatarImage
                            alt={user.name}
                            src={user.image ?? undefined}
                          />
                          <AvatarFallback className="from-primary-violet to-secondary-magenta bg-gradient-to-br text-white">
                            {getInitials(user.name)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex flex-col gap-0.5">
                          <p className="text-sm font-medium">{user.name}</p>
                          <p className="text-muted-foreground text-xs">
                            {user.email}
                          </p>
                        </div>
                      </div>
                      <Link
                        className="text-muted-foreground text-lg font-medium"
                        href="/dashboard"
                        onClick={() => setIsOpen(false)}
                      >
                        Dashboard
                      </Link>
                      <button
                        className="text-destructive text-left text-lg font-medium"
                        onClick={() => {
                          setIsOpen(false);
                          handleLogout();
                        }}
                        type="button"
                      >
                        Log out
                      </button>
                    </>
                  ) : (
                    <>
                      <Link
                        className="text-muted-foreground text-lg font-medium"
                        href="/login"
                        onClick={() => setIsOpen(false)}
                      >
                        Log in
                      </Link>
                      <Button
                        asChild
                        className="h-12 w-full rounded-xl"
                        onClick={() => setIsOpen(false)}
                      >
                        <Link href="/signup">Start selling</Link>
                      </Button>
                    </>
                  )}
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </nav>
  );
}
