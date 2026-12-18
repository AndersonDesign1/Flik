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
      title: "Total purchases",
      value: "0",
      change: "From your account",
      changeType: "neutral" as const,
      icon: ShoppingBag,
    },
    {
      title: "Library products",
      value: "0",
      change: "From your account",
      changeType: "neutral" as const,
      icon: Download,
    },
    {
      title: "Wishlist",
      value: "0",
      change: "From your account",
      changeType: "neutral" as const,
      icon: Heart,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-foreground text-2xl font-semibold">
          Welcome back, {displayName}
        </h2>
        <p className="text-muted-foreground text-sm">
          Your purchases, library and wishlist live here.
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
                  ? "Your store is live"
                  : hasSellerWorkspace
                    ? "Finish your store"
                    : "Start selling"}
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
                ? "Your customer account stays active while you sell. Manage your store from your dashboard."
                : hasSellerWorkspace
                  ? "Selling is on for your account. Create your store to go live."
                  : "Open a store with the account you already have. No second account needed."}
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
              ? "Go to your dashboard"
              : hasSellerWorkspace
                ? "Finish store setup"
                : "Start selling"}
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </Card>

      <Card className="p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-foreground font-semibold">Recent purchases</h3>
          <Link
            className="text-muted-foreground hover:text-foreground text-sm font-medium"
            href="/account/purchases"
          >
            View all →
          </Link>
        </div>

        <div className="border-border rounded-lg border border-dashed p-6 text-center">
          <p className="text-foreground text-sm font-medium">
            No purchases yet.
          </p>
          <p className="text-muted-foreground mt-1 text-xs">
            Products you buy will show up here.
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
