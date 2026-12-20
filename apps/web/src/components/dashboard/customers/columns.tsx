"use client";

import {
  ArrowsDownUpIcon as ArrowUpDown,
  DotsThreeIcon as MoreHorizontal,
} from "@phosphor-icons/react/ssr";
import type { ColumnDef } from "@tanstack/react-table";
import type { DataTableFeatures } from "@/components/dashboard/data-table-features";
import { StatusBadge } from "@/components/shared/status-badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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

export interface Customer {
  customerSince?: string;
  email: string;
  id: string;
  image?: string;
  lastOrder: string;
  name: string;
  spent: number;
  status: "active" | "inactive";
  totalOrders?: number;
}

export const columns: ColumnDef<DataTableFeatures, Customer>[] = [
  {
    id: "select",
    header: ({ table }) => (
      <Checkbox
        aria-label="Select all"
        checked={
          table.getIsAllPageRowsSelected() ||
          (table.getIsSomePageRowsSelected() && "indeterminate")
        }
        onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        aria-label="Select row"
        checked={row.getIsSelected()}
        onCheckedChange={(value) => row.toggleSelected(!!value)}
      />
    ),
    enableSorting: false,
    enableHiding: false,
  },
  {
    accessorKey: "name",
    header: "Customer",
    cell: ({ row }) => (
      <div className="flex items-center gap-3">
        <Avatar className="border-border/30 h-9 w-9 border">
          <AvatarImage src={row.original.image} />
          <AvatarFallback className="bg-surface-2 text-muted-foreground text-xs font-medium">
            {row.original.name.slice(0, 2).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <div>
          <div className="text-foreground text-sm font-medium">
            {row.getValue("name")}
          </div>
          <div className="text-muted-foreground text-xs">
            {row.original.email}
          </div>
        </div>
      </div>
    ),
  },
  {
    accessorKey: "email",
    header: ({ column }) => (
      <Button
        className="text-muted-foreground hover:text-foreground -ml-3 h-8 text-xs font-semibold tracking-wider uppercase"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        variant="ghost"
      >
        Email
        <ArrowUpDown className="ml-1.5 h-3 w-3" />
      </Button>
    ),
    cell: ({ row }) => (
      <div className="text-muted-foreground text-sm">
        {row.getValue("email")}
      </div>
    ),
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => {
      const status = row.getValue("status") as "active" | "inactive";
      return <StatusBadge status={status} type="customer" />;
    },
  },
  {
    accessorKey: "spent",
    header: () => <div className="text-right">Total spent</div>,
    cell: ({ row }) => {
      const amount = Number.parseFloat(row.getValue("spent"));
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
    accessorKey: "lastOrder",
    header: () => <div className="text-right">Last order</div>,
    cell: ({ row }) => (
      <div className="text-muted-foreground text-right text-sm">
        {row.getValue("lastOrder")}
      </div>
    ),
  },
  {
    id: "actions",
    cell: ({ row }) => {
      const customer = row.original;

      return (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button className="h-8 w-8 p-0" variant="ghost">
              <span className="sr-only">Open menu</span>
              <MoreHorizontal className="text-muted-foreground h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel className="text-muted-foreground text-xs font-normal">
              Actions
            </DropdownMenuLabel>
            <DropdownMenuItem
              className="text-sm"
              onClick={() => navigator.clipboard.writeText(customer.id)}
            >
              Copy customer ID
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-sm">
              View details
            </DropdownMenuItem>
            <DropdownMenuItem className="text-sm">
              Edit customer
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      );
    },
  },
];
