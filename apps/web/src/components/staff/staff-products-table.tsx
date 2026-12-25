"use client";

import Link from "next/link";
import { parseAsStringLiteral, useQueryState } from "nuqs";
import { StatStrip } from "@/components/dashboard/home/stat-strip";
import { TablePager } from "@/components/dashboard/live/table-pager";
import {
  pageOf,
  useTableUrlState,
} from "@/components/dashboard/live/table-url-state";
import { ProductKindTile } from "@/components/shared/product-kind-tile";
import { StatusBadge } from "@/components/shared/status-badge";
import { TableToolbar } from "@/components/shared/table-toolbar";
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
import { kindLabel } from "@/lib/product-kind";
import { formatMoney } from "@/lib/seller-stats";

export interface StaffProductRecord {
  _id: string;
  category?: string;
  createdAt: number;
  name: string;
  ownerEmail: string;
  ownerName: string;
  price: number;
  sales: number;
  status: "draft" | "active" | "archived";
  storeName?: string;
  storeSlug?: string;
}

const STATUSES = ["all", "active", "draft", "archived"] as const;
type StatusFilter = (typeof STATUSES)[number];

const STATUS_OPTIONS: { label: string; value: StatusFilter }[] = [
  { label: "All", value: "all" },
  { label: "Live", value: "active" },
  { label: "Drafts", value: "draft" },
  { label: "Archived", value: "archived" },
];

const KEYS = { search: "q", page: "page", open: "product" };
const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});
const count = (value: number) => value.toLocaleString("en-US");

/** Every product on Flik, newest first, for staff to look over. */
export function StaffProductsTable({
  products,
}: {
  products: StaffProductRecord[];
}) {
  const { search, setSearch, page, setPage } = useTableUrlState(KEYS);
  const [status, setStatus] = useQueryState(
    "status",
    parseAsStringLiteral(STATUSES)
      .withDefault("all")
      .withOptions({ history: "replace", clearOnDefault: true })
  );

  const tally = (wanted: StaffProductRecord["status"]) =>
    products.filter((product) => product.status === wanted).length;

  const needle = search.trim().toLowerCase();
  const shown = products.filter((product) => {
    if (status !== "all" && product.status !== status) {
      return false;
    }
    if (!needle) {
      return true;
    }
    return [
      product.name,
      product.ownerName,
      product.ownerEmail,
      product.storeName ?? "",
    ].some((field) => field.toLowerCase().includes(needle));
  });
  const paged = pageOf(shown, page);

  return (
    <div className="flex flex-col gap-6">
      <StatStrip
        stats={[
          {
            label: "Products",
            value: count(products.length),
            caption: "Everything sellers have added",
          },
          {
            label: "Live",
            value: count(tally("active")),
            caption: "Buyers can see these",
          },
          {
            label: "Drafts",
            value: count(tally("draft")),
            caption: "Not published yet",
          },
          {
            label: "Archived",
            value: count(tally("archived")),
            caption: "Taken off sale",
          },
        ]}
      />

      <Card padding="none">
        <TableToolbar
          filters={
            <SegmentedControl
              label="Show products"
              onChange={(value) => {
                setStatus(value);
                setPage(1);
              }}
              options={STATUS_OPTIONS}
              value={status}
            />
          }
          onSearchChange={setSearch}
          searchPlaceholder="Search products…"
          searchValue={search}
          showExport={false}
          showFilter={false}
          title="All products"
        />
        {shown.length === 0 ? (
          <p className="text-body-sm text-muted-foreground px-5 py-10 text-center text-pretty">
            {products.length === 0
              ? "No products yet. They show up here once sellers add them."
              : "No products match that search or filter."}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Product</TableHead>
                  <TableHead>Store</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-end">Price</TableHead>
                  <TableHead className="text-end">Sales</TableHead>
                  <TableHead>Added</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paged.rows.map((product) => (
                  <TableRow key={product._id}>
                    <TableCell>
                      <div className="flex min-w-0 items-center gap-3">
                        <ProductKindTile category={product.category} />
                        <div className="flex min-w-0 flex-col">
                          <span className="truncate font-medium">
                            {product.name}
                          </span>
                          <span className="text-caption text-muted-foreground">
                            {kindLabel(product.category)}
                          </span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex min-w-0 flex-col">
                        {product.storeSlug ? (
                          <Link
                            className="text-link truncate underline-offset-4 hover:underline"
                            href={`/store/${product.storeSlug}`}
                            rel="noopener"
                            target="_blank"
                          >
                            {product.storeName ?? product.storeSlug}
                          </Link>
                        ) : (
                          <span className="text-muted-foreground">
                            No store yet
                          </span>
                        )}
                        <span className="text-caption text-muted-foreground truncate">
                          {product.ownerEmail}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={product.status} type="product" />
                    </TableCell>
                    <TableCell className="text-end tabular-nums">
                      {formatMoney(Math.round(product.price * 100))}
                    </TableCell>
                    <TableCell className="text-end tabular-nums">
                      {count(product.sales)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {dateFormat.format(product.createdAt)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
        <TablePager
          label="Products"
          onPageChange={setPage}
          page={paged.page}
          pageCount={paged.pageCount}
          total={shown.length}
        />
      </Card>
    </div>
  );
}
