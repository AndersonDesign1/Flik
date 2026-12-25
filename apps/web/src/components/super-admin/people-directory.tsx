"use client";

import Link from "next/link";
import { parseAsStringLiteral, useQueryState } from "nuqs";
import { StatStrip } from "@/components/dashboard/home/stat-strip";
import { TablePager } from "@/components/dashboard/live/table-pager";
import {
  pageOf,
  useTableUrlState,
} from "@/components/dashboard/live/table-url-state";
import { TableToolbar } from "@/components/shared/table-toolbar";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { SegmentedControl } from "@/components/ui/segmented-control";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Role } from "@/lib/roles";
import { getRolePresentation } from "@/lib/roles";

type UserType = "buyer" | "seller" | "both" | undefined;

interface PersonRecord {
  _id: string;
  createdAt: number;
  email: string;
  name?: string;
  role: Role;
  storeName?: string;
  storeSlug?: string;
  userType?: UserType;
}

interface PeopleDirectoryProps {
  people: PersonRecord[];
  summary: {
    buyers: number;
    internalTeam: number;
    sellerEnabled: number;
    totalUsers: number;
  };
}

const GROUPS = ["all", "buyers", "sellers", "team"] as const;
type Group = (typeof GROUPS)[number];

const GROUP_OPTIONS: { label: string; value: Group }[] = [
  { label: "All", value: "all" },
  { label: "Buyers", value: "buyers" },
  { label: "Sellers", value: "sellers" },
  { label: "Team", value: "team" },
];

const KEYS = { search: "q", page: "page", open: "person" };
const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});
const count = (value: number) => value.toLocaleString("en-US");

const USES: Record<NonNullable<UserType>, string> = {
  buyer: "Buys",
  seller: "Sells",
  both: "Buys and sells",
};

function initials(name: string | undefined, email: string) {
  const letters = (name?.trim() || email)
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "");
  return letters.join("") || "?";
}

function inGroup(person: PersonRecord, group: Group) {
  switch (group) {
    case "buyers":
      return person.userType === "buyer" || person.userType === "both";
    case "sellers":
      return person.userType === "seller" || person.userType === "both";
    case "team":
      return person.role === "staff" || person.role === "super_admin";
    default:
      return true;
  }
}

/** Everyone on Flik, read only, with what they use it for. */
export function PeopleDirectory({ people, summary }: PeopleDirectoryProps) {
  const { search, setSearch, page, setPage } = useTableUrlState(KEYS);
  const [group, setGroup] = useQueryState(
    "group",
    parseAsStringLiteral(GROUPS)
      .withDefault("all")
      .withOptions({ history: "replace", clearOnDefault: true })
  );

  const needle = search.trim().toLowerCase();
  const shown = people.filter(
    (person) =>
      inGroup(person, group) &&
      (!needle ||
        (person.name?.toLowerCase() ?? "").includes(needle) ||
        person.email.toLowerCase().includes(needle))
  );
  const paged = pageOf(shown, page);

  return (
    <div className="flex flex-col gap-6">
      <StatStrip
        stats={[
          {
            label: "People",
            value: count(summary.totalUsers),
            caption: "Every account on Flik",
          },
          {
            label: "Buyers",
            value: count(summary.buyers),
            caption: "Buy, or buy and sell",
          },
          {
            label: "Sellers",
            value: count(summary.sellerEnabled),
            caption: "Sell, or sell and buy",
          },
          {
            label: "Flik team",
            value: count(summary.internalTeam),
            caption: "Staff and admins",
          },
        ]}
      />

      <Card padding="none">
        <TableToolbar
          filters={
            <SegmentedControl
              label="Show people"
              onChange={(value) => {
                setGroup(value);
                setPage(1);
              }}
              options={GROUP_OPTIONS}
              value={group}
            />
          }
          onSearchChange={setSearch}
          searchPlaceholder="Search people…"
          searchValue={search}
          showExport={false}
          showFilter={false}
          title="Everyone"
        />
        {shown.length === 0 ? (
          <p className="text-body-sm text-muted-foreground px-5 py-10 text-center text-pretty">
            {people.length === 0
              ? "No accounts yet."
              : "No one matches that search or group."}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Person</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Uses Flik to</TableHead>
                  <TableHead>Store</TableHead>
                  <TableHead>Joined</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paged.rows.map((person) => {
                  const role = getRolePresentation(person.role);
                  return (
                    <TableRow key={person._id}>
                      <TableCell>
                        <div className="flex min-w-0 items-center gap-3">
                          <Avatar className="size-8">
                            <AvatarFallback>
                              {initials(person.name, person.email)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex min-w-0 flex-col">
                            <span className="truncate font-medium">
                              {person.name ?? "No name"}
                            </span>
                            <span className="text-caption text-muted-foreground truncate">
                              {person.email}
                            </span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={role.badgeVariant}>{role.label}</Badge>
                      </TableCell>
                      <TableCell>
                        {person.userType ? (
                          USES[person.userType]
                        ) : (
                          <span className="text-muted-foreground">
                            Not chosen yet
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        {person.storeSlug ? (
                          <Link
                            className="text-link underline-offset-4 hover:underline"
                            href={`/store/${person.storeSlug}`}
                            rel="noopener"
                            target="_blank"
                          >
                            {person.storeName ?? person.storeSlug}
                          </Link>
                        ) : (
                          <span className="text-muted-foreground">None</span>
                        )}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {person.createdAt > 0
                          ? dateFormat.format(person.createdAt)
                          : "Not recorded"}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
        <TablePager
          label="People"
          onPageChange={setPage}
          page={paged.page}
          pageCount={paged.pageCount}
          total={shown.length}
        />
      </Card>
    </div>
  );
}
