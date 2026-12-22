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
  /** Undefined while the feed loads. */
  notifications: Notification[] | undefined;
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
  const feed = useQuery(api.notifications.listMine);
  const markAllSeen = useMutation(api.notifications.markAllSeen);

  const notifications = useMemo(
    () =>
      feed?.items.map((item) => ({ ...item, unread: item.at > feed.seenAt })),
    [feed]
  );
  const unreadCount = notifications?.filter((item) => item.unread).length ?? 0;

  const newest = feed?.items.reduce((max, item) => Math.max(max, item.at), 0);
  const markAllAsRead = useCallback(() => {
    // Only what's on screen: a sale that lands right now still shows as new.
    markAllSeen({ upTo: newest }).catch(() => {
      // The badge stays as it was; nothing else depends on this.
    });
  }, [markAllSeen, newest]);

  const value = useMemo(
    () => ({ markAllAsRead, notifications, unreadCount }),
    [markAllAsRead, notifications, unreadCount]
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
