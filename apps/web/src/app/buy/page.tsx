import {
  ArrowRightIcon as ArrowRight,
  StorefrontIcon as Storefront,
} from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { OrderRow } from "@/components/buy/order-row";
import { StatStrip } from "@/components/dashboard/home/stat-strip";
import { AnimatedIcon } from "@/components/ui/animated-icon";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { fetchAuthQuery } from "@/lib/auth-server";
import { formatMoney } from "@/lib/seller-stats";
import { api } from "../../../convex/_generated/api";

const RECENT_COUNT = 3;

function greeting(hour: number) {
  if (hour < 12) {
    return "Good morning";
  }
  return hour < 18 ? "Good afternoon" : "Good evening";
}

export default async function BuyingOverviewPage() {
  const [user, profile, access, orders, library] = await Promise.all([
    fetchAuthQuery(api.users.getCurrentUser),
    fetchAuthQuery(api.profiles.getProfile),
    fetchAuthQuery(api.platform.getWorkspaceAccess),
    fetchAuthQuery(api.payments.listMyOrders),
    fetchAuthQuery(api.payments.listMyLibrary),
  ]);

  const firstName = profile?.firstName || user?.name?.split(" ")[0] || "there";
  const currencies = new Set(orders.map((order) => order.currency));
  const [onlyCurrency] = [...currencies];
  const spent =
    currencies.size === 1 && onlyCurrency
      ? formatMoney(
          Math.round(orders.reduce((sum, o) => sum + o.amount, 0) * 100),
          onlyCurrency.toUpperCase()
        )
      : "—";
  const fileCount = library.reduce((sum, item) => sum + item.files.length, 0);
  const sells = !!(access?.canAccessSeller && access.hasStore);

  return (
    <div className="flex flex-col gap-6">
      <h2 className="text-title-1 text-foreground text-balance">
        {greeting(new Date().getHours())}, {firstName}
      </h2>

      <StatStrip
        stats={[
          {
            label: "Orders",
            value: String(orders.length),
            caption: "Paid, all time",
          },
          {
            label: "Products owned",
            value: String(library.length),
            caption: "In your library",
          },
          {
            label: "Files",
            value: String(fileCount),
            caption: "Ready to download",
          },
          {
            label: "Spent",
            value: orders.length === 0 ? formatMoney(0) : spent,
            caption: "Across your orders",
          },
        ]}
      />

      <Card padding="none">
        <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <h3 className="text-body-sm font-medium">Recent purchases</h3>
          {orders.length > 0 ? (
            <Button asChild size="sm" variant="ghost">
              <Link href="/buy/purchases">All purchases</Link>
            </Button>
          ) : null}
        </div>
        {orders.length === 0 ? (
          <p className="text-muted-foreground text-body-sm border-border border-t px-4 py-6 text-center text-pretty sm:px-6">
            Products you buy show up here.
          </p>
        ) : (
          <ul className="divide-border border-border divide-y border-t">
            {orders.slice(0, RECENT_COUNT).map((order) => (
              <OrderRow key={order._id} order={order} />
            ))}
          </ul>
        )}
      </Card>

      {sells ? null : (
        <Card className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <span className="bg-muted text-foreground flex size-10 shrink-0 items-center justify-center rounded-md">
            <Storefront aria-hidden className="size-5" />
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <p className="text-foreground font-medium text-pretty">
              Sell your own work
            </p>
            <p className="text-muted-foreground text-body-sm text-pretty">
              Open a store on this account. You keep buying as you are.
            </p>
          </div>
          <Button asChild variant="outline">
            <Link href="/sell/start">
              Open a store
              <AnimatedIcon
                aria-hidden
                className="size-4"
                icon={ArrowRight}
                movement="nudge"
              />
            </Link>
          </Button>
        </Card>
      )}
    </div>
  );
}
