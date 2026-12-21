"use client";

import { BellIcon as Bell } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatedIcon } from "@/components/ui/animated-icon";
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
  notificationTypeConfig,
  useNotifications,
} from "@/contexts/notifications-context";

export function NotificationDropdown() {
  const [isMounted, setIsMounted] = useState(false);
  const { notifications, unreadCount, markAllAsRead } = useNotifications();

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Show only first 4 for dropdown
  const displayNotifications = notifications.slice(0, 4);

  if (!isMounted) {
    return <div className="size-8 rounded-md bg-transparent" />;
  }

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          className="relative size-11 sm:size-8"
          size="icon"
          variant="ghost"
        >
          <AnimatedIcon className="h-4 w-4" icon={Bell} movement="ring" />
          {unreadCount > 0 && (
            <span className="bg-destructive text-destructive-foreground absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-medium">
              {unreadCount}
            </span>
          )}
          <span className="sr-only">Notifications</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <div className="flex items-center justify-between px-2 py-1.5">
          <DropdownMenuLabel className="p-0 text-sm font-semibold">
            Notifications
          </DropdownMenuLabel>
          {unreadCount > 0 && (
            <button
              className="text-muted-foreground hover:text-foreground text-xs transition-colors"
              onClick={markAllAsRead}
              type="button"
            >
              Mark all as read
            </button>
          )}
        </div>
        <DropdownMenuSeparator />
        <div className="max-h-80 overflow-y-auto">
          {displayNotifications.length > 0 ? (
            displayNotifications.map((notification) => {
              const config = notificationTypeConfig[notification.type];
              const Icon = config.icon;

              return (
                <DropdownMenuItem
                  className="flex cursor-pointer items-start gap-3 p-3"
                  key={notification.id}
                >
                  <div
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${config.bgColor}`}
                  >
                    <Icon className={`h-4 w-4 ${config.iconColor}`} />
                  </div>
                  <div className="flex-1 space-y-1">
                    <p
                      className={`text-sm leading-tight ${
                        notification.read
                          ? "text-muted-foreground"
                          : "text-foreground font-medium"
                      }`}
                    >
                      {notification.title}
                    </p>
                    <p className="text-muted-foreground text-xs">
                      {notification.description}
                    </p>
                    <p className="text-muted-foreground/60 text-[10px]">
                      {notification.time}
                    </p>
                  </div>
                  {!notification.read && (
                    <div className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-blue-500" />
                  )}
                </DropdownMenuItem>
              );
            })
          ) : (
            <div className="p-6 text-center">
              <Bell className="text-muted-foreground/50 mx-auto h-8 w-8" />
              <p className="text-muted-foreground mt-2 text-sm">
                No notifications
              </p>
            </div>
          )}
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          asChild
          className="text-foreground justify-center text-xs font-medium"
        >
          <Link href="/settings/notifications">View all notifications</Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
