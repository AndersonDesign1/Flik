"use client";

import {
  CaretLeftIcon as ChevronLeft,
  CaretRightIcon as ChevronRight,
  MagnifyingGlassIcon as Search,
  SlidersIcon as Settings2,
} from "@phosphor-icons/react/ssr";
import type {
  ColumnDef,
  ColumnFiltersState,
  ColumnVisibilityState,
  RowData,
  RowSelectionState,
  SortingState,
} from "@tanstack/react-table";
import { flexRender, useTable } from "@tanstack/react-table";
import type { ReactNode } from "react";
import { useState } from "react";
import type { DataTableFeatures } from "@/components/dashboard/data-table-features";
import { dataTableFeatures } from "@/components/dashboard/data-table-features";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

/** Paging done by the server. The table's pager buttons drive it. */
export interface DataTablePager {
  hasNext: boolean;
  hasPrevious: boolean;
  onNext: () => void;
  onPrevious: () => void;
}

interface DataTableProps<TData extends RowData> {
  /** Buttons for the toolbar's right end, like "Add product". */
  actions?: ReactNode;
  columns: ColumnDef<DataTableFeatures, TData>[];
  data: TData[];
  /** Shown when there are no rows at all, as opposed to none matching a search. */
  emptyLabel?: string;
  /** True while the first rows are still on their way. */
  isLoading?: boolean;
  onRowClick?: (row: TData) => void;
  pager?: DataTablePager;
  selectedId?: string;
}

export function DataTable<TData extends RowData>({
  actions,
  columns,
  data,
  emptyLabel = "Nothing here yet.",
  isLoading = false,
  onRowClick,
  pager,
  selectedId,
}: DataTableProps<TData>) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] =
    useState<ColumnVisibilityState>({});
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});

  const table = useTable({
    features: dataTableFeatures,
    data,
    columns,
    manualPagination: pager !== undefined,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    state: {
      sorting,
      columnFilters,
      columnVisibility,
      rowSelection,
    },
  });

  let emptyMessage = "Nothing matches that search.";
  if (isLoading) {
    emptyMessage = "Loading…";
  } else if (data.length === 0) {
    emptyMessage = emptyLabel;
  }

  const selectedCount = table.getFilteredSelectedRowModel().rows.length;
  const shownCount = table.getFilteredRowModel().rows.length;
  let countLabel = `${shownCount} shown`;
  if (isLoading) {
    countLabel = "Loading products…";
  } else if (selectedCount > 0) {
    countLabel = `${selectedCount} of ${shownCount} selected`;
  }

  const canPrevious = pager
    ? pager.hasPrevious && !isLoading
    : table.getCanPreviousPage();
  const canNext = pager ? pager.hasNext && !isLoading : table.getCanNextPage();

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <div className="flex flex-1 items-center gap-3">
          <div className="relative w-full sm:w-64 lg:w-72">
            <Search
              aria-hidden
              className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
            />
            <Input
              aria-label="Search by name"
              className="pl-9"
              onChange={(event) =>
                table.getColumn("name")?.setFilterValue(event.target.value)
              }
              placeholder="Search by name…"
              value={
                (table.getColumn("name")?.getFilterValue() as
                  | string
                  | undefined) ?? ""
              }
            />
          </div>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              className="ml-auto hidden lg:flex"
              size="sm"
              variant="outline"
            >
              <Settings2 className="h-4 w-4" />
              View
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-[150px]">
            <DropdownMenuLabel className="text-muted-foreground text-xs font-normal">
              Toggle columns
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {table
              .getAllColumns()
              .filter((column) => column.getCanHide())
              .map((column) => (
                <DropdownMenuCheckboxItem
                  checked={column.getIsVisible()}
                  className="text-sm capitalize"
                  key={column.id}
                  onCheckedChange={(value) => column.toggleVisibility(!!value)}
                >
                  {column.id}
                </DropdownMenuCheckboxItem>
              ))}
          </DropdownMenuContent>
        </DropdownMenu>
        {actions}
      </div>

      {/* Table */}
      <div className="border-border bg-card overflow-x-auto rounded-lg border">
        <Table className="min-w-[600px]">
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow
                className="border-border/40 border-b hover:bg-transparent"
                key={headerGroup.id}
              >
                {headerGroup.headers.map((header) => (
                  <TableHead className="h-11" key={header.id}>
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => {
                const isActive =
                  selectedId &&
                  (row.original as { id?: string }).id === selectedId;
                return (
                  <TableRow
                    className={cn(
                      "border-border/20 border-b transition-colors last:border-0",
                      onRowClick && "hover:bg-muted/50 cursor-pointer",
                      isActive && "bg-brand-soft"
                    )}
                    data-state={row.getIsSelected() && "selected"}
                    key={row.id}
                    onClick={() => onRowClick?.(row.original)}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <TableCell className="py-4" key={cell.id}>
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext()
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                );
              })
            ) : (
              <TableRow>
                <TableCell
                  className="text-muted-foreground h-24 text-center text-sm"
                  colSpan={columns.length}
                >
                  {emptyMessage}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between py-2">
        <p aria-live="polite" className="text-muted-foreground text-sm">
          {countLabel}
        </p>
        <div className="flex items-center gap-2">
          <Button
            disabled={!canPrevious}
            onClick={() => (pager ? pager.onPrevious() : table.previousPage())}
            size="icon"
            variant="outline"
          >
            <span className="sr-only">Previous page</span>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            disabled={!canNext}
            onClick={() => (pager ? pager.onNext() : table.nextPage())}
            size="icon"
            variant="outline"
          >
            <span className="sr-only">Next page</span>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
