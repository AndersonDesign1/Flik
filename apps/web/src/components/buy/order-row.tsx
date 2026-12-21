import { ArrowRightIcon as ArrowRight } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { formatMoney } from "@/lib/seller-stats";

export interface BuyerOrder {
  _id: string;
  amount: number;
  currency: string;
  items: { name: string; productId: string }[];
  paidAt: number;
  storeName?: string;
}

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

/** "Notion Planner" or "Notion Planner and 2 more". */
export function orderTitle(items: BuyerOrder["items"]) {
  const [first, ...rest] = items;
  if (!first) {
    return "Order";
  }
  return rest.length > 0 ? `${first.name} and ${rest.length} more` : first.name;
}

/** One paid order: what it was, who sold it, when, the total and a link. */
export function OrderRow({ order }: { order: BuyerOrder }) {
  const total =
    order.amount === 0
      ? "Free"
      : formatMoney(
          Math.round(order.amount * 100),
          order.currency.toUpperCase()
        );
  return (
    <li>
      <Link
        className="hover:bg-muted focus-visible:ring-ring duration-fast flex items-center gap-4 px-4 py-3 transition-colors focus-visible:ring-2 focus-visible:outline-none sm:px-6"
        href={`/order/success?order=${order._id}`}
      >
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-foreground truncate text-sm font-medium">
            {orderTitle(order.items)}
          </span>
          <span className="text-muted-foreground text-caption truncate">
            {order.storeName ? `${order.storeName} · ` : ""}
            {dateFormatter.format(order.paidAt)}
          </span>
        </span>
        <span className="text-foreground text-sm font-medium tabular-nums">
          {total}
        </span>
        <ArrowRight aria-hidden className="text-muted-foreground size-4" />
      </Link>
    </li>
  );
}
