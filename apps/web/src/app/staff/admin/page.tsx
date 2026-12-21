import {
  CaretRightIcon as ChevronRight,
  ShieldCheckIcon as ShieldCheck,
  StorefrontIcon as Store,
  TrendUpIcon as TrendingUp,
  UsersIcon as Users,
} from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { StatsGrid } from "@/components/shared/stats-grid";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { fetchAuthQuery } from "@/lib/auth-server";
import type { Role } from "@/lib/roles";
import { api } from "../../../../convex/_generated/api";

function getInternalBadgeVariant(role: Role) {
  if (role === "super_admin") {
    return "default";
  }

  if (role === "user") {
    return "secondary";
  }

  return "accent";
}

export default async function SuperAdminPage() {
  const [overview, sellers, internalRoster] = await Promise.all([
    fetchAuthQuery(api.platform.getSuperAdminOverview),
    fetchAuthQuery(api.platform.listSellerPerformance),
    fetchAuthQuery(api.platform.listAdminRoster),
  ]);

  const internalTeam = internalRoster.slice(0, 4);
  const totalInternal = overview.superAdmins + overview.staff;
  const userMix = [
    {
      label: "Buyers",
      value: overview.buyers,
      tone: "secondary" as const,
    },
    {
      label: "Seller-enabled",
      value: overview.sellers,
      tone: "success" as const,
    },
    {
      label: "Internal team",
      value: totalInternal,
      tone: "warning" as const,
    },
  ];

  const metrics = [
    {
      title: "Platform Users",
      value: overview.totalUsers.toString(),
      change: `${overview.buyers} buyers`,
      changeType: "neutral" as const,
      icon: Users,
    },
    {
      title: "Internal team",
      value: (overview.superAdmins + overview.staff).toString(),
      change: `${overview.superAdmins} super admin`,
      changeType: "neutral" as const,
      icon: ShieldCheck,
    },
    {
      title: "Active Stores",
      value: overview.activeStores.toString(),
      change: `${overview.sellers} seller accounts`,
      changeType: "positive" as const,
      icon: Store,
    },
    {
      title: "Products Listed",
      value: overview.products.toString(),
      change: "Marketplace-wide inventory",
      changeType: "neutral" as const,
      icon: TrendingUp,
    },
  ];

  const recentSellers = sellers.slice(0, 5);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h2 className="text-foreground text-2xl font-semibold">
          Governance Overview
        </h2>
        <p className="text-muted-foreground text-sm">
          Watch the whole platform, keep tabs on the internal team, and step in
          only when governance needs an owner decision.
        </p>
      </div>

      <StatsGrid metrics={metrics} />

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <Card className="p-6">
          <div className="mb-4 flex items-start justify-between gap-4">
            <div>
              <h3 className="text-foreground font-semibold">Platform mix</h3>
              <p className="text-muted-foreground text-sm">
                High-level visibility across buyers, seller-enabled accounts,
                and the internal team.
              </p>
            </div>
            <Link
              className="text-primary-violet inline-flex items-center gap-1 text-sm font-medium hover:underline"
              href="/staff/admin/admins"
            >
              Internal roster
              <ChevronRight className="size-4" />
            </Link>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {userMix.map((segment) => (
              <div
                className="border-border/40 bg-muted/20 rounded-xl border p-4"
                key={segment.label}
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="text-foreground text-sm font-medium">
                    {segment.label}
                  </p>
                  <Badge variant={segment.tone}>{segment.value}</Badge>
                </div>
                <p className="text-foreground mt-4 text-3xl font-semibold">
                  {segment.value}
                </p>
                <p className="text-muted-foreground mt-2 text-xs">
                  {overview.totalUsers === 0
                    ? "No account data yet"
                    : `${Math.round((segment.value / overview.totalUsers) * 100)}% of platform accounts`}
                </p>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-6">
          <div className="mb-4 flex items-start justify-between gap-4">
            <div>
              <h3 className="text-foreground font-semibold">Internal team</h3>
              <p className="text-muted-foreground text-sm">
                Preview the latest internal access assignments without leaving
                the governance dashboard.
              </p>
            </div>
            <Link
              className="text-primary-violet inline-flex items-center gap-1 text-sm font-medium hover:underline"
              href="/staff/admin/admins"
            >
              Manage access
              <ChevronRight className="size-4" />
            </Link>
          </div>
          <div className="space-y-3">
            {internalTeam.length === 0 ? (
              <p className="text-muted-foreground text-sm">
                No staff or super admins assigned yet.
              </p>
            ) : (
              internalTeam.map((member) => (
                <div
                  className="border-border/40 flex items-center justify-between rounded-lg border p-3"
                  key={`${member.email}-${member.role}`}
                >
                  <div className="min-w-0">
                    <p className="text-foreground truncate text-sm font-medium">
                      {member.name}
                    </p>
                    <p className="text-muted-foreground truncate text-xs">
                      {member.email}
                    </p>
                  </div>
                  <Badge variant={getInternalBadgeVariant(member.role)}>
                    {member.role.replace("_", " ")}
                  </Badge>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-foreground font-semibold">Recent Stores</h3>
            <Link
              className="text-primary-violet text-sm font-medium hover:underline"
              href="/staff/admin/sellers"
            >
              View all
            </Link>
          </div>
          <div className="space-y-3">
            {overview.recentStores.length === 0 ? (
              <p className="text-muted-foreground text-sm">
                No stores have been created yet.
              </p>
            ) : (
              overview.recentStores.map((store) => (
                <div
                  className="border-border/40 flex items-center justify-between rounded-lg border p-3"
                  key={store.slug}
                >
                  <div>
                    <p className="text-foreground text-sm font-medium">
                      {store.name}
                    </p>
                    <p className="text-muted-foreground text-xs">
                      {store.ownerName}
                    </p>
                  </div>
                  <span className="text-muted-foreground text-xs">
                    /store/{store.slug}
                  </span>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card className="p-6">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-foreground font-semibold">Seller Snapshot</h3>
            <Link
              className="text-primary-violet text-sm font-medium hover:underline"
              href="/staff/admin/sellers"
            >
              View sellers
            </Link>
          </div>
          <div className="space-y-3">
            {sellers.length === 0 ? (
              <p className="text-muted-foreground text-sm">
                Seller performance will appear after stores are created.
              </p>
            ) : (
              recentSellers.map((seller) => (
                <div
                  className="border-border/40 flex items-center justify-between rounded-lg border p-3"
                  key={seller.slug}
                >
                  <div>
                    <p className="text-foreground text-sm font-medium">
                      {seller.name}
                    </p>
                    <p className="text-muted-foreground text-xs">
                      {seller.ownerName}
                    </p>
                    <div className="mt-2">
                      <Badge
                        variant={
                          seller.userType === "both" ? "accent" : "secondary"
                        }
                      >
                        {seller.userType === "both"
                          ? "Buyer + Seller"
                          : "Seller only"}
                      </Badge>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-foreground text-sm font-medium">
                      {seller.activeProducts} live
                    </p>
                    <p className="text-muted-foreground text-xs">
                      {seller.totalProducts} total
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
