import { StorefrontIcon as Storefront } from "@phosphor-icons/react/ssr";
import { StatStrip } from "@/components/dashboard/home/stat-strip";
import {
  StaffListCard,
  StaffListRow,
} from "@/components/staff/staff-list-card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { IconTile } from "@/components/ui/icon-tile";
import { fetchAuthQuery } from "@/lib/auth-server";
import { getRolePresentation } from "@/lib/roles";
import { api } from "../../../../convex/_generated/api";

const count = (value: number) => value.toLocaleString("en-US");
const opened = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
});

function initials(name: string, email: string) {
  const letters = (name.trim() || email)
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "");
  return letters.join("") || "?";
}

/** Each group's share of everyone, as a thin meter. */
function PeopleMix({
  groups,
  total,
}: {
  groups: { label: string; value: number }[];
  total: number;
}) {
  return (
    <Card className="flex flex-col gap-4">
      <h2 className="text-title-3">Who’s on Flik</h2>
      <ul className="flex flex-col gap-4">
        {groups.map((group) => {
          const share = total ? Math.round((group.value / total) * 100) : 0;
          return (
            <li className="flex flex-col gap-2" key={group.label}>
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-body-sm font-medium">{group.label}</span>
                <span className="text-body-sm tabular-nums">
                  {count(group.value)}
                  <span className="text-muted-foreground"> · {share}%</span>
                </span>
              </div>
              <div
                aria-hidden
                className="bg-muted h-1 overflow-hidden rounded-full"
              >
                <div
                  className="bg-chart-1 h-full rounded-full"
                  style={{ width: `${group.value ? Math.max(2, share) : 0}%` }}
                />
              </div>
            </li>
          );
        })}
      </ul>
      <p className="text-caption text-muted-foreground text-pretty">
        Someone who buys and sells counts in both groups.
      </p>
    </Card>
  );
}

export default async function SuperAdminPage() {
  const [overview, roster] = await Promise.all([
    fetchAuthQuery(api.platform.getSuperAdminOverview),
    fetchAuthQuery(api.platform.listAdminRoster),
  ]);
  const team = overview.superAdmins + overview.staff;

  return (
    <div className="flex flex-col gap-6">
      <StatStrip
        stats={[
          {
            label: "People",
            value: count(overview.totalUsers),
            caption: `${count(overview.buyers)} buy on Flik`,
          },
          {
            label: "Flik team",
            value: count(team),
            caption: `${count(overview.superAdmins)} super ${overview.superAdmins === 1 ? "admin" : "admins"}`,
          },
          {
            label: "Open stores",
            value: count(overview.activeStores),
            caption: `${count(overview.sellers)} people can sell`,
          },
          {
            label: "Products",
            value: count(overview.products),
            caption: "Live, drafts and archived",
          },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <PeopleMix
          groups={[
            { label: "Buyers", value: overview.buyers },
            { label: "Sellers", value: overview.sellers },
            { label: "Flik team", value: team },
          ]}
          total={overview.totalUsers}
        />

        <StaffListCard
          empty="No staff or admins yet. Invite them from the Users page."
          href="/staff/users"
          linkLabel="Manage roles"
          title="Flik team"
        >
          {roster.slice(0, 5).map((member) => {
            const role = getRolePresentation(member.role);
            return (
              <StaffListRow
                detail={member.email}
                figure={<Badge variant={role.badgeVariant}>{role.label}</Badge>}
                key={member.email}
                name={member.name}
                tile={
                  <Avatar className="size-8">
                    <AvatarFallback>
                      {initials(member.name, member.email)}
                    </AvatarFallback>
                  </Avatar>
                }
              />
            );
          })}
        </StaffListCard>

        <StaffListCard
          empty="New stores show up here once sellers open them."
          href="/staff/sellers"
          linkLabel="All stores"
          title="Newest stores"
        >
          {overview.recentStores.map((store) => (
            <StaffListRow
              detail={store.ownerName}
              figure={opened.format(store.createdAt)}
              figureDetail="Created"
              key={store.slug}
              name={store.name}
              tile={<IconTile icon={Storefront} tone="violet" />}
            />
          ))}
        </StaffListCard>
      </div>
    </div>
  );
}
