"use client";

import {
  ShoppingBagIcon as ShoppingBag,
  StorefrontIcon as Storefront,
} from "@phosphor-icons/react/ssr";
import { IconTile } from "@/components/ui/icon-tile";
import type { Notification } from "@/contexts/notifications-context";
import { formatMoney } from "@/lib/seller-stats";
import { timeAgo } from "@/lib/time-ago";
import { cn } from "@/lib/utils";

/** What a notification says, in one place for the bell and the page. */
export function notificationText(item: Notification) {
  const amount = formatMoney(item.amountMinor, item.currency);
  return item.kind === "sale"
    ? {
        title: `New sale: ${amount}`,
        body: `${item.party} bought ${item.product}.`,
      }
    : {
        title: "Your purchase is ready",
        body: `${item.product} from ${item.party} is in your library.`,
      };
}

/** One notification: a kind tile, what happened and when. */
export function NotificationRow({
  className,
  item,
  now,
}: {
  className?: string;
  item: Notification;
  now: number;
}) {
  const { body, title } = notificationText(item);
  return (
    <div className={cn("flex min-w-0 items-start gap-3", className)}>
      <IconTile
        icon={item.kind === "sale" ? Storefront : ShoppingBag}
        tone={item.kind === "sale" ? "green" : "blue"}
      />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p
          className={cn(
            "text-body-sm text-pretty",
            item.unread
              ? "text-foreground font-medium"
              : "text-muted-foreground"
          )}
        >
          {title}
          {item.unread ? <span className="sr-only"> (new)</span> : null}
        </p>
        <p className="text-body-sm text-muted-foreground text-pretty">{body}</p>
        <p className="text-caption text-muted-foreground">
          {timeAgo(item.at, now)}
        </p>
      </div>
    </div>
  );
}
