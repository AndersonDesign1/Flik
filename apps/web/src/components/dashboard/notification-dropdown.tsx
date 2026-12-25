"use client";

import { BellIcon as Bell } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { useState } from "react";
import { NotificationRow } from "@/components/dashboard/notification-row";
import { AnimatedIcon } from "@/components/ui/animated-icon";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useNotifications } from "@/contexts/notifications-context";

const SHOWN = 5;

/** The bell in the top bar: a count of new items and the latest few. */
export function NotificationDropdown({ href }: { href: string }) {
  const { markAllAsRead, notifications, unreadCount } = useNotifications();
  // Read once per open, so "5 min ago" doesn't tick while you read.
  const [now, setNow] = useState(() => Date.now());
  const badgeText = unreadCount > 9 ? "9+" : String(unreadCount);
  const label =
    unreadCount > 0 ? `Notifications, ${unreadCount} new` : "Notifications";

  return (
    <DropdownMenu
      modal={false}
      onOpenChange={(open) => {
        if (open) {
          setNow(Date.now());
        }
      }}
    >
      <DropdownMenuTrigger asChild>
        <Button
          aria-label={label}
          className="relative"
          size="compact"
          variant="ghost"
        >
          <AnimatedIcon className="size-4" icon={Bell} movement="ring" />
          {unreadCount > 0 ? (
            <span
              aria-hidden
              className="bg-danger text-caption text-inverse-foreground absolute -end-0.5 -top-0.5 flex min-w-4 items-center justify-center rounded-full px-1 leading-4 font-medium tabular-nums"
            >
              {badgeText}
            </span>
          ) : null}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <div className="flex items-center justify-between gap-2 px-2 py-1.5">
          <p className="text-body-sm font-medium">Notifications</p>
          {unreadCount > 0 ? (
            <Button onClick={markAllAsRead} size="sm" variant="ghost">
              Mark all as read
            </Button>
          ) : null}
        </div>
        <DropdownMenuSeparator />
        {notifications && notifications.length > 0 ? (
          <div className="max-h-96 overflow-y-auto overscroll-contain">
            {notifications.slice(0, SHOWN).map((item) => (
              <DropdownMenuItem asChild key={item.id}>
                <Link href={item.href}>
                  <NotificationRow item={item} now={now} />
                </Link>
              </DropdownMenuItem>
            ))}
          </div>
        ) : (
          <p className="text-body-sm text-muted-foreground px-3 py-6 text-center text-pretty">
            {notifications
              ? "Sales and purchases show up here as they happen."
              : "Loading…"}
          </p>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link className="justify-center" href={href}>
            See all notifications
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
