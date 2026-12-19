"use client";

import { Repeat, UserPlus, Users, Wallet } from "lucide-react";
import { useState } from "react";
import { MetricCard } from "@/components/shared/metric-card";
import { TableToolbar } from "@/components/shared/table-toolbar";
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
import { customersFrom, DAY_MS, formatMoney } from "@/lib/seller-stats";
import { downloadCsv } from "./csv";
import { DashboardSkeleton, NoStoreYet, TruncatedNote } from "./live-shared";
import { SalesTable } from "./sales-table";
import { useSellerSales } from "./use-seller-sales";

const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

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
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  if (isLoading) {
    return <DashboardSkeleton />;
  }
  if (!hasStore && sales.length === 0) {
    return <NoStoreYet />;
  }

  const customers = customersFrom(sales);
  const newThisMonth = customers.filter(
    (customer) => customer.firstOrderAt >= now - 30 * DAY_MS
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
  const selected = customers.find((customer) => customer.id === selectedId);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h2 className="text-foreground text-lg font-semibold">Customers</h2>
        <p className="text-muted-foreground text-sm">
          Everyone who has bought from your store.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          icon={Users}
          subtext="All time"
          title="Customers"
          value={customers.length.toLocaleString()}
        />
        <MetricCard
          icon={UserPlus}
          subtext="First order in the last 30 days"
          title="New customers"
          value={newThisMonth.toLocaleString()}
        />
        <MetricCard
          icon={Repeat}
          subtext="Bought more than once"
          title="Repeat customers"
          value={repeat.toLocaleString()}
        />
        <MetricCard
          icon={Wallet}
          subtext="Average spent per customer"
          title="Average value"
          value={formatMoney(
            customers.length ? Math.round(totalSpent / customers.length) : 0
          )}
        />
      </div>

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
                {shown.map((customer) => (
                  <TableRow
                    className="border-border/20 hover:bg-muted/50 cursor-pointer transition-colors"
                    key={customer.id}
                    onClick={() => setSelectedId(customer.id)}
                  >
                    <TableCell className="py-3">
                      <button
                        className="flex min-h-11 flex-col items-start text-left"
                        onClick={(event) => {
                          event.stopPropagation();
                          setSelectedId(customer.id);
                        }}
                        type="button"
                      >
                        <span className="text-foreground font-medium">
                          {customer.name}
                        </span>
                        <span className="text-muted-foreground text-xs">
                          {customer.email}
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
              />
            </>
          ) : null}
        </SheetContent>
      </Sheet>
    </div>
  );
}
