"use client";

import { StorefrontIcon as Storefront } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { StatStrip } from "@/components/dashboard/home/stat-strip";
import { TablePager } from "@/components/dashboard/live/table-pager";
import {
  pageOf,
  useTableUrlState,
} from "@/components/dashboard/live/table-url-state";
import { TableToolbar } from "@/components/shared/table-toolbar";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { IconTile } from "@/components/ui/icon-tile";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export interface StaffSellerRecord {
  activeProducts: number;
  createdAt: number;
  name: string;
  ownerEmail: string;
  ownerName: string;
  slug: string;
  status: "draft" | "active";
  totalProducts: number;
  totalSales: number;
  userType?: "buyer" | "seller" | "both";
}

const KEYS = { search: "q", page: "page", open: "store" };
const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});
const count = (value: number) => value.toLocaleString("en-US");
const sum = (
  sellers: StaffSellerRecord[],
  pick: (s: StaffSellerRecord) => number
) => sellers.reduce((total, seller) => total + pick(seller), 0);

/** Every store on Flik with its owner and how much it sells. */
export function StaffSellersTable({
  sellers,
}: {
  sellers: StaffSellerRecord[];
}) {
  const { search, setSearch, page, setPage } = useTableUrlState(KEYS);

  const needle = search.trim().toLowerCase();
  const shown = needle
    ? sellers.filter((seller) =>
        [seller.name, seller.ownerName, seller.ownerEmail, seller.slug].some(
          (field) => field.toLowerCase().includes(needle)
        )
      )
    : sellers;
  const sorted = [...shown].sort((a, b) => b.createdAt - a.createdAt);
  const paged = pageOf(sorted, page);

  return (
    <div className="flex flex-col gap-6">
      <StatStrip
        stats={[
          {
            label: "Stores",
            value: count(sellers.length),
            caption: "Opened or still being set up",
          },
          {
            label: "Open stores",
            value: count(sellers.filter((s) => s.status === "active").length),
            caption: "Buyers can visit these",
          },
          {
            label: "Live products",
            value: count(sum(sellers, (s) => s.activeProducts)),
            caption: "Across every store",
          },
          {
            label: "Sales",
            value: count(sum(sellers, (s) => s.totalSales)),
            caption: "Products sold, all time",
          },
        ]}
      />

      <Card padding="none">
        <TableToolbar
          onSearchChange={setSearch}
          searchPlaceholder="Search stores…"
          searchValue={search}
          showExport={false}
          showFilter={false}
          title="All stores"
        />
        {sorted.length === 0 ? (
          <p className="text-body-sm text-muted-foreground px-5 py-10 text-center text-pretty">
            {sellers.length === 0
              ? "No stores yet. They show up here once sellers open one."
              : "No stores match that search."}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Store</TableHead>
                  <TableHead>Owner</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-end">Products</TableHead>
                  <TableHead className="text-end">Sales</TableHead>
                  <TableHead>Opened</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paged.rows.map((seller) => (
                  <TableRow key={seller.slug}>
                    <TableCell>
                      <div className="flex min-w-0 items-center gap-3">
                        <IconTile icon={Storefront} tone="violet" />
                        <div className="flex min-w-0 flex-col">
                          <Link
                            className="truncate font-medium underline-offset-4 hover:underline"
                            href={`/store/${seller.slug}`}
                            rel="noopener"
                            target="_blank"
                          >
                            {seller.name}
                          </Link>
                          <span className="text-caption text-muted-foreground truncate">
                            /store/{seller.slug}
                          </span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex min-w-0 flex-col">
                        <span className="truncate">{seller.ownerName}</span>
                        <span className="text-caption text-muted-foreground truncate">
                          {seller.ownerEmail}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          seller.status === "active" ? "success" : "secondary"
                        }
                      >
                        {seller.status === "active" ? "Open" : "Setting up"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-end tabular-nums">
                      {count(seller.activeProducts)}
                      <span className="text-muted-foreground">
                        {" "}
                        of {count(seller.totalProducts)}
                      </span>
                    </TableCell>
                    <TableCell className="text-end tabular-nums">
                      {count(seller.totalSales)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {dateFormat.format(seller.createdAt)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
        <TablePager
          label="Stores"
          onPageChange={setPage}
          page={paged.page}
          pageCount={paged.pageCount}
          total={sorted.length}
        />
      </Card>
    </div>
  );
}
