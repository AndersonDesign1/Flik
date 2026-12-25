"use client";

import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { createContext, useCallback, useContext, useMemo } from "react";
import { api } from "../../convex/_generated/api";

export type Notification = FunctionReturnType<
  typeof api.notifications.listMine
>["items"][number] & { unread: boolean };

interface NotificationsContextType {
  markAllAsRead: () => void;
  /** There are older ones than these. */
  more: boolean;
  /** Undefined while the feed loads. */
  notifications: Notification[] | undefined;
  /** Anything after this is new. Undefined while the feed loads. */
  seenAt: number | undefined;
  unreadCount: number;
}

const NotificationsContext = createContext<NotificationsContextType | null>(
  null
);

/** The bell's feed: real sales and purchases, read state kept on the profile. */
export function NotificationsProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const feed = useQuery(api.notifications.listMine, {});
  const markAllSeen = useMutation(api.notifications.markAllSeen);

  const notifications = useMemo(
    () =>
      feed?.items.map((item) => ({ ...item, unread: item.at > feed.seenAt })),
    [feed]
  );
  const unreadCount = notifications?.filter((item) => item.unread).length ?? 0;

  const markAllAsRead = useCallback(() => {
    markAllSeen().catch(() => {
      // The badge stays as it was; nothing else depends on this.
    });
  }, [markAllSeen]);

  const value = useMemo(
    () => ({
      markAllAsRead,
      more: feed?.more ?? false,
      notifications,
      seenAt: feed?.seenAt,
      unreadCount,
    }),
    [feed, markAllAsRead, notifications, unreadCount]
  );

  return (
    <NotificationsContext.Provider value={value}>
      {children}
    </NotificationsContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationsContext);
  if (!context) {
    throw new Error(
      "useNotifications must be used within NotificationsProvider"
    );
  }
  return context;
}
