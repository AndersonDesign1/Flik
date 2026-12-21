"use client";

import { BellIcon as Bell } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { useState } from "react";
import { NotificationRow } from "@/components/dashboard/notification-row";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Skeleton } from "@/components/ui/skeleton";
import { useNotifications } from "@/contexts/notifications-context";
import { useNow } from "@/hooks/use-now";

type Filter = "all" | "new";

/** Every notification, newest first, with a filter for the new ones. */
export default function NotificationsPage() {
  const { markAllAsRead, notifications, unreadCount } = useNotifications();
  const [filter, setFilter] = useState<Filter>("all");
  const now = useNow();

  if (!notifications) {
    return (
      <div aria-busy className="flex max-w-2xl flex-col gap-6">
        <span className="sr-only" role="status">
          Loading your notifications…
        </span>
        <Skeleton className="h-10 w-56" />
        <Skeleton className="h-96" />
      </div>
    );
  }

  const shown =
    filter === "new"
      ? notifications.filter((item) => item.unread)
      : notifications;

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl
          label="Show"
          onChange={setFilter}
          options={[
            { label: "All", value: "all" },
            {
              label: unreadCount > 0 ? `New (${unreadCount})` : "New",
              value: "new",
            },
          ]}
          value={filter}
        />
        {unreadCount > 0 ? (
          <Button onClick={markAllAsRead} variant="outline">
            Mark all as read
          </Button>
        ) : null}
      </div>

      {shown.length > 0 ? (
        <Card padding="none">
          <ul className="divide-border divide-y">
            {shown.map((item) => (
              <li key={item.id}>
                <Link
                  className="hover:bg-muted focus-visible:bg-muted focus-visible:ring-ring flex px-5 py-4 transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-inset"
                  href={item.href}
                >
                  <NotificationRow item={item} now={now} />
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      ) : (
        <EmptyState
          description={
            filter === "new" && notifications.length > 0
              ? "You’ve seen everything. New sales and purchases show up here."
              : "Your sales and purchases show up here as they happen."
          }
          icon={Bell}
          title={
            filter === "new" && notifications.length > 0
              ? "You’re all caught up"
              : "No notifications yet"
          }
        />
      )}
    </div>
  );
}
