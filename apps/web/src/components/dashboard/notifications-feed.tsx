"use client";

import { useQuery } from "convex/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { notificationText } from "@/components/dashboard/notification-row";
import { Prop } from "@/components/landing/prop";
import { BandAside } from "@/components/shared/band-aside";
import { ProductBox } from "@/components/storefront/product-box";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Skeleton } from "@/components/ui/skeleton";
import type { Notification } from "@/contexts/notifications-context";
import { useNotifications } from "@/contexts/notifications-context";
import { useNow } from "@/hooks/use-now";
import { byDay } from "@/lib/notification-days";
import { formatMoney } from "@/lib/seller-stats";
import { api } from "../../../convex/_generated/api";

type Filter = "all" | "purchase" | "sale";

const FILTERS: { label: string; value: Filter }[] = [
  { label: "All", value: "all" },
  { label: "Sales", value: "sale" },
  { label: "Purchases", value: "purchase" },
];
const OLDER = 60;
const MOST = 200;

const time = new Intl.DateTimeFormat("en-US", {
  hour: "numeric",
  minute: "2-digit",
});

/** "$221.00 from 3 sales", when every sale that day was in one currency. */
function dayTotal(items: Notification[]) {
  const sales = items.filter((item) => item.kind === "sale");
  const [first] = sales;
  if (!first || sales.some((sale) => sale.currency !== first.currency)) {
    return null;
  }
  const sum = sales.reduce((total, sale) => total + sale.amountMinor, 0);
  return `${formatMoney(sum, first.currency)} from ${sales.length} ${sales.length === 1 ? "sale" : "sales"}`;
}

function Row({ isNew, item }: { isNew: boolean; item: Notification }) {
  const sold = item.kind === "sale";
  return (
    <li className="border-border border-b last:border-0">
      <Link
        className="focus-visible:ring-ring group flex items-center gap-4 rounded-lg py-4 outline-none focus-visible:ring-2 sm:gap-6"
        href={item.href}
      >
        <div className="w-14 shrink-0 sm:w-18">
          <ProductBox
            category={item.category}
            coverUrl={item.coverUrl}
            name={item.product}
          />
        </div>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-body font-medium text-pretty underline-offset-4 group-hover:underline">
            {sold
              ? `${item.party} bought ${item.product}`
              : `${item.product} is in your library`}
          </span>
          <span className="text-body-sm text-muted-foreground">
            {sold ? "" : `From ${item.party}, `}
            {time.format(item.at)}
          </span>
        </span>
        {isNew ? <Badge variant="brand">New</Badge> : null}
        <span className="font-display text-title-1 shrink-0 tabular-nums">
          {sold ? formatMoney(item.amountMinor, item.currency) : null}
        </span>
        <span className="sr-only">{notificationText(item).title}</span>
      </Link>
    </li>
  );
}

function Quiet({ filter }: { filter: Filter }) {
  return (
    <div className="flex flex-col items-center gap-6 py-10 text-center">
      <Prop className="h-auto w-44" name="bell" sizes="176px" />
      <div className="flex flex-col gap-1">
        <h2 className="text-title-2 text-balance">Nothing has rung yet</h2>
        <p className="text-body-sm text-muted-foreground max-w-sm text-pretty">
          {filter === "purchase"
            ? "What you buy on Flik shows up here, ready to open."
            : "When someone buys from you, it shows up here straight away."}
        </p>
      </div>
    </div>
  );
}

/**
 * Every sale and purchase, day by day. Opening the page clears the bell; what
 * was new when you came in keeps its badge until you leave.
 */
export function NotificationsFeed() {
  const { markAllAsRead, more, notifications, seenAt, unreadCount } =
    useNotifications();
  const now = useNow();
  const [filter, setFilter] = useState<Filter>("all");
  const [limit, setLimit] = useState(0);
  const older = useQuery(
    api.notifications.listMine,
    limit > 0 ? { limit } : "skip"
  );
  const [newSince, setNewSince] = useState<number>();
  if (seenAt !== undefined && newSince === undefined) {
    setNewSince(seenAt);
  }

  useEffect(() => {
    if (unreadCount > 0) {
      markAllAsRead();
    }
  }, [markAllAsRead, unreadCount]);

  if (!notifications) {
    return (
      <div aria-busy className="flex max-w-3xl flex-col gap-6">
        <span className="sr-only" role="status">
          Loading your notifications…
        </span>
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-96" />
      </div>
    );
  }

  const all: Notification[] =
    older?.items.map((item) => ({ ...item, unread: false })) ?? notifications;
  const shown = all.filter((item) => filter === "all" || item.kind === filter);
  const hasMore = (older ? older.more : more) ?? false;

  return (
    <div className="flex flex-col gap-10 lg:gap-14">
      <BandAside>
        <SegmentedControl
          label="Show"
          onChange={setFilter}
          options={FILTERS}
          value={filter}
        />
      </BandAside>
      {shown.length > 0 ? (
        byDay(shown, now).map((day) => (
          <section
            className="grid gap-x-12 gap-y-1 lg:grid-cols-[14rem_minmax(0,1fr)]"
            key={day.key}
          >
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 self-start lg:sticky lg:top-6 lg:flex-col lg:pt-4">
              <h2 className="text-title-2 text-balance">{day.label}</h2>
              <p className="text-body-sm text-muted-foreground tabular-nums">
                {dayTotal(day.items)}
              </p>
            </div>
            <ul>
              {day.items.map((item) => (
                <Row
                  isNew={item.at > (newSince ?? now)}
                  item={item}
                  key={item.id}
                />
              ))}
            </ul>
          </section>
        ))
      ) : (
        <Quiet filter={filter} />
      )}
      {hasMore && shown.length > 0 ? (
        <Button
          className="self-start"
          disabled={limit > 0 && !older}
          onClick={() => setLimit(limit === 0 ? OLDER : MOST)}
          variant="outline"
        >
          Show older ones
        </Button>
      ) : null}
    </div>
  );
}
