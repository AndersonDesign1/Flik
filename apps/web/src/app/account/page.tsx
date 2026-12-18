import { ArrowRight, Download, Heart, ShoppingBag, Store } from "lucide-react";
import Link from "next/link";
import { StatsGrid } from "@/components/shared/stats-grid";
import { Card } from "@/components/ui/card";
import { fetchAuthQuery } from "@/lib/auth-server";
import { api } from "../../../convex/_generated/api";

export default async function AccountDashboardPage() {
  const [user, profile, workspaceAccess, myStore] = await Promise.all([
    fetchAuthQuery(api.users.getCurrentUser),
    fetchAuthQuery(api.profiles.getProfile),
    fetchAuthQuery(api.platform.getWorkspaceAccess),
    fetchAuthQuery(api.stores.getMyStore),
  ]);

  const profileDisplayName = [profile?.firstName, profile?.lastName]
    .filter((part): part is string => Boolean(part))
    .join(" ");
  const emailUsername = user?.email ? user.email.split("@")[0] : undefined;
  const displayName =
    profileDisplayName || user?.name || emailUsername || "there";
  const hasSellerWorkspace = !!workspaceAccess?.canAccessSeller;
  const hasStore = !!myStore;

  const userMetrics = [
    {
      title: "Total Purchases",
      value: "0",
      change: "Connected to live account",
      changeType: "neutral" as const,
      icon: ShoppingBag,
    },
    {
      title: "Library Items",
      value: "0",
      change: "Synced from your account",
      changeType: "neutral" as const,
      icon: Download,
    },
    {
      title: "Wishlist",
      value: "0",
      change: "Synced from your account",
      changeType: "neutral" as const,
      icon: Heart,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-foreground text-2xl font-semibold">
          Welcome back, {displayName}! 👋
        </h2>
        <p className="text-muted-foreground text-sm">
          Your dashboard is now connected to your account profile.
        </p>
      </div>

      <StatsGrid metrics={userMetrics} />

      <Card className="p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1">
            <div className="text-primary-violet flex items-center gap-2 text-sm">
              <Store className="size-4" />
              <span className="font-medium">
                {hasSellerWorkspace && hasStore
                  ? "Seller workspace active"
                  : hasSellerWorkspace
                    ? "Finish your storefront"
                    : "Expand into selling"}
              </span>
            </div>
            <h3 className="text-foreground text-xl font-semibold">
              {hasSellerWorkspace && hasStore
                ? (myStore?.name ?? "Manage your store")
                : hasSellerWorkspace
                  ? "Create your store"
                  : "Create your store"}
            </h3>
            <p className="text-muted-foreground max-w-2xl text-sm">
              {hasSellerWorkspace && hasStore
                ? "Your buyer account stays active while you sell through a separate workspace."
                : hasSellerWorkspace
                  ? "Your seller role is enabled, but you still need to create a store before your storefront can go live."
                  : "Launch a seller workspace without creating a second account. Buyers and sellers can coexist on one profile."}
            </p>
          </div>
          <Link
            className="bg-primary-violet hover:bg-primary-violet/90 inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-white transition-colors"
            href={
              hasSellerWorkspace && hasStore
                ? "/dashboard"
                : "/account/start-selling"
            }
          >
            {hasSellerWorkspace && hasStore
              ? "Open Seller Workspace"
              : hasSellerWorkspace
                ? "Finish Store Setup"
                : "Start Selling"}
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </Card>

      <Card className="p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-foreground font-semibold">Recent Purchases</h3>
          <Link
            className="text-muted-foreground hover:text-foreground text-sm font-medium"
            href="/account/purchases"
          >
            View all →
          </Link>
        </div>

        <div className="border-border rounded-lg border border-dashed p-6 text-center">
          <p className="text-foreground text-sm font-medium">
            No purchases yet
          </p>
          <p className="text-muted-foreground mt-1 text-xs">
            Once you buy products, they&apos;ll appear here automatically.
          </p>
          <Link
            className="text-primary-violet mt-4 inline-flex text-xs font-medium hover:underline"
            href="/account/discover"
          >
            Discover products
          </Link>
        </div>
      </Card>
    </div>
  );
}
