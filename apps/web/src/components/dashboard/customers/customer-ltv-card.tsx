"use client";

import { TrendUpIcon as TrendingUp } from "@phosphor-icons/react/ssr";
import type { Customer } from "@/components/dashboard/customers/columns";
import { Card } from "@/components/ui/card";

interface CustomerLTVCardProps {
  maxSpent?: number;
  topCustomers: Customer[];
  totalLTV?: string;
  trend?: string;
}

export function CustomerLTVCard({
  totalLTV,
  trend,
  topCustomers,
  maxSpent = 3200,
}: CustomerLTVCardProps) {
  const sortedCustomers = [...topCustomers]
    .sort((a, b) => b.spent - a.spent)
    .slice(0, 4);

  return (
    <Card className="lg:col-span-2">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="text-muted-foreground text-sm font-medium">
            Customer Lifetime Value
          </h3>
          {totalLTV ? (
            <div className="text-foreground mt-1 text-2xl font-bold tracking-tight tabular-nums">
              {totalLTV}
            </div>
          ) : null}
          {trend ? (
            <div className="mt-0.5 flex items-center gap-1.5">
              <span className="flex items-center gap-0.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                <TrendingUp className="h-3 w-3" />
                {trend}
              </span>
              <span className="text-muted-foreground text-xs">
                vs last quarter
              </span>
            </div>
          ) : null}
        </div>
      </div>

      <div className="space-y-4">
        <h4 className="text-muted-foreground text-xs font-medium tracking-wider uppercase">
          Top Customers by LTV
        </h4>
        {sortedCustomers.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            No customer spend data yet.
          </p>
        ) : (
          sortedCustomers.map((customer, index) => (
            <div className="flex items-center gap-4" key={customer.id}>
              <span className="text-muted-foreground w-6 text-sm font-semibold">
                #{index + 1}
              </span>
              <div className="flex-1">
                <div className="mb-1 flex items-center justify-between">
                  <span className="text-foreground text-sm font-medium">
                    {customer.name}
                  </span>
                  <span className="text-foreground text-sm font-semibold tabular-nums">
                    {"$"}
                    {customer.spent.toLocaleString()}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                  <div
                    className="h-full rounded-full bg-blue-500 transition-all"
                    style={{
                      width: `${maxSpent > 0 ? (customer.spent / maxSpent) * 100 : 0}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </Card>
  );
}
