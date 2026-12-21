"use client";

import { TableToolbar } from "@/components/shared/table-toolbar";
import { ProductKindTile } from "@/components/shared/product-kind-tile";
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
import { useProductCategories } from "@/hooks/use-product-categories";
import type { Sale } from "@/lib/seller-stats";
import { formatMoney, orderNumber } from "@/lib/seller-stats";
import { downloadCsv } from "./csv";
import { SaleDetail } from "./sale-detail";
import { TablePager } from "./table-pager";
import type { TableUrlKeys } from "./table-url-state";
import { pageOf, useTableUrlState } from "./table-url-state";

const DEFAULT_KEYS: TableUrlKeys = { search: "q", page: "page", open: "order" };

const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});
const timeFormat = new Intl.DateTimeFormat("en-US", {
  hour: "numeric",
  minute: "2-digit",
});

function productNames(sale: Sale) {
  return sale.items.map((item) => item.name).join(", ");
}

function exportSales(sales: Sale[]) {
  downloadCsv(
    "flik-sales.csv",
    [
      "Order",
      "Paid at",
      "Customer",
      "Email",
      "Products",
      "Currency",
      "Buyer paid",
      "Flik fee",
      "Your earnings",
    ],
    sales.map((sale) => [
      orderNumber(sale.orderId),
      new Date(sale.paidAt).toISOString(),
      sale.buyerName,
      sale.buyerEmail,
      productNames(sale),
      sale.currency,
      (sale.amountMinor / 100).toFixed(2),
      (sale.platformFeeMinor / 100).toFixed(2),
      ((sale.amountMinor - sale.platformFeeMinor) / 100).toFixed(2),
    ])
  );
}

/**
 * Paid orders with search, CSV export and a detail sheet. Search, page and
 * the open order live in the URL under `urlKeys`. With `limit`, it shows
 * only the newest rows; otherwise it pages through all of them.
 */
export function SalesTable({
  sales,
  title = "Recent sales",
  limit,
  urlKeys = DEFAULT_KEYS,
}: {
  sales: Sale[];
  title?: string;
  limit?: number;
  urlKeys?: TableUrlKeys;
}) {
  const { search, setSearch, page, setPage, openId, setOpenId } =
    useTableUrlState(urlKeys);
  const categories = useProductCategories();
  const selected = openId
    ? (sales.find((sale) => sale.orderId === openId) ?? null)
    : null;

  const needle = search.trim().toLowerCase();
  const matching = needle
    ? sales.filter(
        (sale) =>
          sale.buyerName.toLowerCase().includes(needle) ||
          sale.buyerEmail.toLowerCase().includes(needle) ||
          orderNumber(sale.orderId).toLowerCase().includes(needle) ||
          productNames(sale).toLowerCase().includes(needle)
      )
    : sales;
  const paged = pageOf(matching, page);
  const shown = limit ? matching.slice(0, limit) : paged.rows;

  return (
    <Card className="overflow-hidden p-0">
      <TableToolbar
        onExport={() => exportSales(matching)}
        onSearchChange={setSearch}
        searchPlaceholder="Search sales"
        searchValue={search}
        showExport={sales.length > 0}
        showFilter={false}
        title={title}
      />

      {shown.length === 0 ? (
        <p className="text-muted-foreground px-5 py-10 text-center text-sm">
          {sales.length === 0
            ? "No sales yet. When someone buys from your store, it shows up here."
            : "No sales match that search."}
        </p>
      ) : (
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-border/30 hover:bg-transparent">
                <TableHead className="h-11">
                  Order
                </TableHead>
                <TableHead className="h-11">
                  Customer
                </TableHead>
                <TableHead className="h-11">
                  Product
                </TableHead>
                <TableHead className="h-11 text-right">
                  Amount
                </TableHead>
                <TableHead className="h-11 text-right">
                  Your earnings
                </TableHead>
                <TableHead className="h-11">Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {shown.map((sale) => (
                <TableRow
                  className="border-border/20 hover:bg-muted/50 cursor-pointer transition-colors"
                  key={sale.orderId}
                  onClick={() => setOpenId(sale.orderId)}
                >
                  <TableCell className="py-3">
                    <button
                      className="min-h-11 font-medium underline-offset-4 hover:underline"
                      onClick={(event) => {
                        event.stopPropagation();
                        setOpenId(sale.orderId);
                      }}
                      type="button"
                    >
                      {orderNumber(sale.orderId)}
                    </button>
                  </TableCell>
                  <TableCell className="py-3">{sale.buyerName}</TableCell>
                  <TableCell className="max-w-64 py-3">
                    <span className="flex min-w-0 items-center gap-3">
                      <ProductKindTile
                        category={categories.get(sale.items[0]?.productId ?? "")}
                      />
                      <span className="text-muted-foreground truncate">
                        {productNames(sale)}
                      </span>
                    </span>
                  </TableCell>
                  <TableCell className="py-3 text-right font-semibold tabular-nums">
                    {formatMoney(sale.amountMinor, sale.currency)}
                  </TableCell>
                  <TableCell className="py-3 text-right tabular-nums">
                    {formatMoney(
                      sale.amountMinor - sale.platformFeeMinor,
                      sale.currency
                    )}
                  </TableCell>
                  <TableCell className="py-3 whitespace-nowrap">
                    <span className="text-foreground">
                      {dateFormat.format(sale.paidAt)}
                    </span>{" "}
                    <span className="text-muted-foreground text-xs">
                      {timeFormat.format(sale.paidAt)}
                    </span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      {limit ? null : (
        <TablePager
          label={title}
          onPageChange={setPage}
          page={paged.page}
          pageCount={paged.pageCount}
          total={matching.length}
        />
      )}

      <Sheet
        onOpenChange={(open) => !open && setOpenId(null)}
        open={!!selected}
      >
        <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
          <SheetTitle className="sr-only">Order details</SheetTitle>
          {selected ? <SaleDetail sale={selected} /> : null}
        </SheetContent>
      </Sheet>
    </Card>
  );
}
