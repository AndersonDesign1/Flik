import {
  ArrowRightIcon as ArrowRight,
  ShoppingBagIcon as ShoppingBag,
  StorefrontIcon as Storefront,
} from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { OrderRow } from "@/components/buy/order-row";
import { StatStrip } from "@/components/dashboard/home/stat-strip";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { IconTile } from "@/components/ui/icon-tile";
import { fetchAuthQuery } from "@/lib/auth-server";
import { formatMoney } from "@/lib/seller-stats";
import { api } from "../../../convex/_generated/api";

const RECENT_COUNT = 3;

export default async function BuyingOverviewPage() {
  const [user, profile, access, orders, summary, library] = await Promise.all([
    fetchAuthQuery(api.users.getCurrentUser),
    fetchAuthQuery(api.profiles.getProfile),
    fetchAuthQuery(api.platform.getWorkspaceAccess),
    fetchAuthQuery(api.payments.listMyOrders),
    fetchAuthQuery(api.payments.myOrderSummary),
    fetchAuthQuery(api.payments.listMyLibrary),
  ]);

  const firstName = profile?.firstName || user?.name?.split(" ")[0] || "there";
  let spent = "—";
  if (summary.count === 0) {
    spent = formatMoney(0);
  } else if (summary.currency && summary.spentMinor !== undefined) {
    spent = formatMoney(summary.spentMinor, summary.currency.toUpperCase());
  }
  const fileCount = library.reduce((sum, item) => sum + item.files.length, 0);
  const sells = !!(access?.canAccessSeller && access.hasStore);

  return (
    <div className="flex flex-col gap-6">
      <h2 className="text-title-1 text-foreground text-balance">
        Welcome back, {firstName}
      </h2>

      <StatStrip
        stats={[
          {
            label: "Orders",
            value: String(summary.count),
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
            value: spent,
            caption: "Across your orders",
          },
        ]}
      />

      {orders.length === 0 ? (
        <EmptyState
          action={
            <Button asChild variant="outline">
              <Link href="/categories">Explore Flik</Link>
            </Button>
          }
          description="Products you buy show up here, ready to download."
          icon={ShoppingBag}
          title="No purchases yet"
          tone="blue"
        />
      ) : (
        <Card padding="none">
          <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <h3 className="text-title-3">Recent purchases</h3>
            <Button asChild size="sm" variant="ghost">
              <Link href="/buy/purchases">All purchases</Link>
            </Button>
          </div>
          <ul className="divide-border border-border divide-y border-t">
            {orders.slice(0, RECENT_COUNT).map((order) => (
              <OrderRow key={order._id} order={order} />
            ))}
          </ul>
        </Card>
      )}

      {sells ? null : (
        <Card className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <IconTile icon={Storefront} size="md" tone="violet" />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <h3 className="text-title-3 text-pretty">Sell your own work</h3>
            <p className="text-muted-foreground text-body-sm text-pretty">
              Open a store on this account. You keep buying as you are.
            </p>
          </div>
          <Button asChild variant="outline">
            <Link href="/sell/start">
              Open a store
              <ArrowRight aria-hidden className="size-4" />
            </Link>
          </Button>
        </Card>
      )}
    </div>
  );
}
