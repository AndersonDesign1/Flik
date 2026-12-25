"use client";

import {
  ArrowsDownUpIcon as ArrowUpDown,
  CaretDownIcon as CaretDown,
} from "@phosphor-icons/react/ssr";
import type { ColumnDef } from "@tanstack/react-table";
import Image from "next/image";
import Link from "next/link";
import type { DataTableFeatures } from "@/components/dashboard/data-table-features";
import { ProductKindTile } from "@/components/shared/product-kind-tile";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { kindLabel } from "@/lib/product-kind";

export interface DashboardProduct {
  /** The stored category, which picks the kind tile and its label. */
  category?: string;
  id: string;
  image: string;
  inventory: number;
  name: string;
  price: number;
  sales: number;
  slug: string;
  status: "active" | "draft" | "archived";
  storeName?: string;
  storeSlug?: string;
}

export const columns: ColumnDef<DataTableFeatures, DashboardProduct>[] = [
  {
    id: "select",
    header: ({ table }) => (
      <Checkbox
        aria-label="Select all"
        checked={
          table.getIsAllPageRowsSelected() ||
          (table.getIsSomePageRowsSelected() && "indeterminate")
        }
        className="translate-y-[2px]"
        onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        aria-label="Select row"
        checked={row.getIsSelected()}
        className="translate-y-[2px]"
        onCheckedChange={(value) => row.toggleSelected(!!value)}
      />
    ),
    enableSorting: false,
    enableHiding: false,
  },
  {
    accessorKey: "name",
    header: ({ column }) => (
      <Button
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        size="sm"
        variant="ghost"
      >
        Product
        <ArrowUpDown aria-hidden className="size-3" />
      </Button>
    ),
    cell: ({ row }) => {
      const product = row.original;
      return (
        <div className="flex min-w-0 items-center gap-3">
          {product.image ? (
            <div className="border-border bg-muted relative size-8 shrink-0 overflow-hidden rounded-md border">
              {/* Covers can be SVG, which the image optimizer refuses. */}
              <Image
                alt=""
                className="object-cover"
                fill
                src={product.image}
                unoptimized
              />
            </div>
          ) : (
            <ProductKindTile category={product.category} />
          )}
          <div className="flex min-w-0 flex-col">
            <span className="text-foreground truncate text-sm font-medium">
              {product.name}
            </span>
            <span className="text-muted-foreground truncate text-xs">
              {kindLabel(product.category)}
            </span>
          </div>
        </div>
      );
    },
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => {
      const status = row.getValue("status") as "active" | "draft" | "archived";
      return <StatusBadge status={status} type="product" />;
    },
  },
  {
    accessorKey: "price",
    header: () => <div className="text-right">Price</div>,
    cell: ({ row }) => {
      const amount = Number.parseFloat(row.getValue("price"));
      const formatted = new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
      }).format(amount);
      return (
        <div className="text-foreground text-right font-semibold tabular-nums">
          {formatted}
        </div>
      );
    },
  },
  {
    accessorKey: "inventory",
    header: () => <div className="text-right">Inventory</div>,
    cell: ({ row }) => (
      <div className="text-muted-foreground text-right tabular-nums">
        {row.getValue("inventory")}
      </div>
    ),
  },
  {
    accessorKey: "sales",
    header: ({ column }) => (
      <div className="flex justify-end">
        <Button
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          size="sm"
          variant="ghost"
        >
          Sales
          <ArrowUpDown aria-hidden className="size-3" />
        </Button>
      </div>
    ),
    cell: ({ row }) => (
      <div className="text-muted-foreground text-right tabular-nums">
        {row.getValue("sales")}
      </div>
    ),
  },
  {
    id: "actions",
    cell: ({ row }) => {
      const product = row.original;

      return (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              aria-label={`Manage ${product.name}`}
              size="sm"
              variant="quiet"
            >
              Manage
              <CaretDown aria-hidden className="size-3" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel className="text-muted-foreground text-xs font-normal">
              Actions
            </DropdownMenuLabel>
            <DropdownMenuItem
              className="text-sm"
              onClick={() => navigator.clipboard.writeText(product.id)}
            >
              Copy product ID
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            {product.status !== "archived" && (
              <DropdownMenuItem asChild className="text-sm">
                <Link href={`/sell/products/${product.slug}/edit`}>
                  Edit product
                </Link>
              </DropdownMenuItem>
            )}
            {Boolean(product.storeSlug) && product.status === "active" && (
              <DropdownMenuItem asChild className="text-sm">
                <Link href={`/products/${product.slug}`}>
                  View product page
                </Link>
              </DropdownMenuItem>
            )}
            {Boolean(product.storeSlug) && product.status !== "active" && (
              <DropdownMenuItem className="text-sm" disabled>
                Publish product to view page
              </DropdownMenuItem>
            )}
            {!product.storeSlug && (
              <DropdownMenuItem asChild className="text-sm">
                <Link href="/sell/start">Finish storefront setup</Link>
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      );
    },
  },
];
