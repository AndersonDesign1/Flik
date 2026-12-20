"use client";

import {
  CalendarBlankIcon as Calendar,
  CurrencyDollarIcon as DollarSign,
  EnvelopeSimpleIcon as Mail,
  PackageIcon as Package,
} from "@phosphor-icons/react/ssr";
import type { Customer } from "@/components/dashboard/customers/columns";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

interface CustomerDetailProps {
  customer: Customer & { customerSince?: string; totalOrders?: number };
}

const statusConfig = {
  active: {
    bg: "bg-emerald-50 dark:bg-emerald-500/10",
    text: "text-emerald-600 dark:text-emerald-400",
    border: "border-emerald-200 dark:border-emerald-500/20",
    label: "Active",
  },
  inactive: {
    bg: "bg-gray-50 dark:bg-gray-500/10",
    text: "text-gray-600 dark:text-gray-400",
    border: "border-gray-200 dark:border-gray-500/20",
    label: "Inactive",
  },
};

export function CustomerDetail({ customer }: CustomerDetailProps) {
  const status = statusConfig[customer.status];
  const formattedSpent = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(customer.spent);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="border-border/40 flex-shrink-0 border-b pb-6">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar className="h-12 w-12">
            <AvatarImage src={customer.image} />
            <AvatarFallback className="text-sm font-medium">
              {customer.name.slice(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <h2 className="text-foreground truncate text-lg font-semibold tracking-tight">
              {customer.name}
            </h2>
            <div className="mt-0.5 flex items-center gap-2">
              <p className="text-muted-foreground text-sm">{customer.email}</p>
              <span
                className={cn(
                  "inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium capitalize",
                  status.bg,
                  status.text,
                  status.border
                )}
              >
                {status.label}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 space-y-6 overflow-y-auto py-6">
        <div className="grid grid-cols-2 gap-3">
          <div className="border-border/40 bg-card rounded-xl border p-4">
            <div className="text-muted-foreground mb-2 flex items-center gap-2">
              <DollarSign className="h-4 w-4" />
              <span className="text-xs font-medium">Lifetime value</span>
            </div>
            <div className="text-xl font-bold tabular-nums">
              {formattedSpent}
            </div>
          </div>
          <div className="border-border/40 bg-card rounded-xl border p-4">
            <div className="text-muted-foreground mb-2 flex items-center gap-2">
              <Package className="h-4 w-4" />
              <span className="text-xs font-medium">Last order</span>
            </div>
            <div className="text-xl font-bold tabular-nums">
              {customer.lastOrder}
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <h3 className="text-muted-foreground text-xs font-medium tracking-wider uppercase">
            Customer Details
          </h3>
          <div className="divide-border/40 border-border/40 bg-card divide-y rounded-xl border">
            <div className="flex items-center justify-between p-4">
              <div className="text-muted-foreground flex items-center gap-2.5">
                <Mail className="h-4 w-4" />
                <span className="text-sm">Email</span>
              </div>
              <span className="text-foreground text-sm font-medium">
                {customer.email}
              </span>
            </div>
            <div className="flex items-center justify-between p-4">
              <div className="text-muted-foreground flex items-center gap-2.5">
                <Calendar className="h-4 w-4" />
                <span className="text-sm">Customer since</span>
              </div>
              <span className="text-foreground text-sm font-medium">
                {customer.customerSince ?? "Not available"}
              </span>
            </div>
            <div className="flex items-center justify-between p-4">
              <div className="text-muted-foreground flex items-center gap-2.5">
                <Package className="h-4 w-4" />
                <span className="text-sm">Total orders</span>
              </div>
              <span className="text-foreground text-sm font-medium">
                {customer.totalOrders ?? "Not available"}
              </span>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <h3 className="text-muted-foreground text-xs font-medium tracking-wider uppercase">
            Private Notes
          </h3>
          <div className="border-border/40 bg-card space-y-4 rounded-xl border p-4">
            <div className="space-y-2">
              <Label className="text-sm" htmlFor="notes">
                Notes
              </Label>
              <Textarea
                className="min-h-[100px] resize-none"
                id="notes"
                placeholder="Add notes about this customer..."
              />
            </div>
          </div>
        </div>
      </div>

      <div className="border-border/40 flex flex-shrink-0 gap-3 border-t pt-6">
        <Button className="flex-1 gap-2" size="lg" variant="outline">
          Archive
        </Button>
        <Button className="flex-1 gap-2" size="lg">
          Save Notes
        </Button>
      </div>
    </div>
  );
}
