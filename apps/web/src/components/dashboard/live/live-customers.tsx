"use client";

import { StatStrip } from "@/components/dashboard/home/stat-strip";
import { TableToolbar } from "@/components/shared/table-toolbar";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { CustomerSummary } from "@/lib/seller-stats";
import {
  customersFrom,
  formatMoney,
  startOfLastDays,
} from "@/lib/seller-stats";
import { downloadCsv } from "./csv";
import { DashboardSkeleton, NoStoreYet, TruncatedNote } from "./live-shared";
import { SalesTable } from "./sales-table";
import { TablePager } from "./table-pager";
import { pageOf, useTableUrlState } from "./table-url-state";
import { useSellerSales } from "./use-seller-sales";

const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

function initials(name: string) {
  const letters = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "");
  return letters.join("") || "?";
}

const CUSTOMER_KEYS = { search: "q", page: "page", open: "customer" };
/** The open customer's own orders, shown in their panel. */
const CUSTOMER_ORDER_KEYS = {
  search: "orderQ",
  page: "orderPage",
  open: "order",
};

function exportCustomers(customers: CustomerSummary[]) {
  downloadCsv(
    "flik-customers.csv",
    ["Name", "Email", "Orders", "Spent (USD)", "First order", "Last order"],
    customers.map((customer) => [
      customer.name,
      customer.email,
      customer.orders,
      (customer.spentMinor / 100).toFixed(2),
      new Date(customer.firstOrderAt).toISOString(),
      new Date(customer.lastOrderAt).toISOString(),
    ])
  );
}

/** Everyone who has bought from the seller, from real orders. */
export function LiveCustomers() {
  const { isLoading, hasStore, sales, now, truncated } = useSellerSales();
  const {
    search,
    setSearch,
    page,
    setPage,
    openId: selectedId,
    setOpenId: setSelectedId,
  } = useTableUrlState(CUSTOMER_KEYS, Object.values(CUSTOMER_ORDER_KEYS));

  if (isLoading) {
    return <DashboardSkeleton />;
  }
  if (!hasStore && sales.length === 0) {
    return <NoStoreYet />;
  }

  const customers = customersFrom(sales);
  const newThisMonth = customers.filter(
    (customer) => customer.firstOrderAt >= startOfLastDays(now, 30)
  ).length;
  const repeat = customers.filter((customer) => customer.orders > 1).length;
  const totalSpent = customers.reduce((sum, c) => sum + c.spentMinor, 0);

  const needle = search.trim().toLowerCase();
  const shown = needle
    ? customers.filter(
        (customer) =>
          customer.name.toLowerCase().includes(needle) ||
          customer.email.toLowerCase().includes(needle)
      )
    : customers;
  const paged = pageOf(shown, page);
  const selected = customers.find((customer) => customer.id === selectedId);

  return (
    <div className="flex flex-col gap-6">
      <StatStrip
        stats={[
          {
            label: "Customers",
            value: customers.length.toLocaleString(),
            caption: "All time",
          },
          {
            label: "New customers",
            value: newThisMonth.toLocaleString(),
            caption: "First order in the last 30 days",
          },
          {
            label: "Repeat customers",
            value: repeat.toLocaleString(),
            caption: "Bought more than once",
          },
          {
            label: "Average value",
            value: formatMoney(
              customers.length ? Math.round(totalSpent / customers.length) : 0
            ),
            caption: "Spent per customer",
          },
        ]}
      />

      <Card className="overflow-hidden p-0">
        <TableToolbar
          onExport={() => exportCustomers(shown)}
          onSearchChange={setSearch}
          searchPlaceholder="Search customers"
          searchValue={search}
          showExport={customers.length > 0}
          showFilter={false}
          title="All customers"
        />
        {shown.length === 0 ? (
          <p className="text-muted-foreground px-5 py-10 text-center text-sm">
            {customers.length === 0
              ? "No customers yet. Your buyers show up here after their first order."
              : "No customers match that search."}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-border/30 hover:bg-transparent">
                  <TableHead className="h-11 text-xs font-medium">
                    Customer
                  </TableHead>
                  <TableHead className="h-11 text-right text-xs font-medium">
                    Orders
                  </TableHead>
                  <TableHead className="h-11 text-right text-xs font-medium">
                    Spent
                  </TableHead>
                  <TableHead className="h-11 text-xs font-medium">
                    Last order
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paged.rows.map((customer) => (
                  <TableRow
                    className="border-border/20 hover:bg-muted/50 cursor-pointer transition-colors"
                    key={customer.id}
                    onClick={() => setSelectedId(customer.id)}
                  >
                    <TableCell className="py-3">
                      <button
                        className="flex min-h-11 items-center gap-3 text-left"
                        onClick={(event) => {
                          event.stopPropagation();
                          setSelectedId(customer.id);
                        }}
                        type="button"
                      >
                        <Avatar className="size-8">
                          <AvatarFallback>
                            {initials(customer.name)}
                          </AvatarFallback>
                        </Avatar>
                        <span className="flex min-w-0 flex-col">
                          <span className="text-foreground font-medium">
                            {customer.name}
                          </span>
                          <span className="text-muted-foreground text-xs">
                            {customer.email}
                          </span>
                        </span>
                      </button>
                    </TableCell>
                    <TableCell className="py-3 text-right tabular-nums">
                      {customer.orders}
                    </TableCell>
                    <TableCell className="py-3 text-right font-semibold tabular-nums">
                      {formatMoney(customer.spentMinor)}
                    </TableCell>
                    <TableCell className="py-3 whitespace-nowrap">
                      {dateFormat.format(customer.lastOrderAt)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
        <TablePager
          label="Customers"
          onPageChange={setPage}
          page={paged.page}
          pageCount={paged.pageCount}
          total={shown.length}
        />
      </Card>
      {truncated ? <TruncatedNote /> : null}

      <Sheet
        onOpenChange={(open) => !open && setSelectedId(null)}
        open={!!selected}
      >
        <SheetContent className="flex w-full flex-col gap-6 overflow-y-auto sm:max-w-2xl">
          <SheetTitle className="sr-only">Customer details</SheetTitle>
          {selected ? (
            <>
              <div className="flex flex-col gap-1">
                <h2 className="text-foreground text-lg font-semibold">
                  {selected.name}
                </h2>
                {selected.email ? (
                  <a
                    className="text-muted-foreground hover:text-foreground inline-flex min-h-11 items-center text-sm"
                    href={`mailto:${selected.email}`}
                  >
                    {selected.email}
                  </a>
                ) : null}
                <p className="text-muted-foreground text-sm">
                  {selected.orders} {selected.orders === 1 ? "order" : "orders"}{" "}
                  · {formatMoney(selected.spentMinor)} spent · customer since{" "}
                  {dateFormat.format(selected.firstOrderAt)}
                </p>
              </div>
              <SalesTable
                sales={sales.filter((sale) => sale.buyerId === selected.id)}
                title="Their orders"
                urlKeys={CUSTOMER_ORDER_KEYS}
              />
            </>
          ) : null}
        </SheetContent>
      </Sheet>
    </div>
  );
}
