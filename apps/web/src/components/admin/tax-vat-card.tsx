"use client";

import { GlobeIcon as Globe } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface CountryTax {
  code: string;
  collected: number;
  flag: string;
  name: string;
  pending: number;
  rate: string;
  remitted: number;
  status: "current" | "pending" | "overdue";
}

interface ComplianceAlert {
  amount: number;
  country: string;
  dueDate: string;
  message: string;
  priority: "high" | "medium" | "low";
}

interface TaxVatCardProps {
  complianceAlerts: ComplianceAlert[];
  countries: CountryTax[];
  pendingRemittance: number;
  showViewMore?: boolean;
  totalCollected: number;
  totalRemitted: number;
}

const statusColors = {
  current: "bg-emerald-500",
  pending: "bg-amber-500",
  overdue: "bg-red-500",
};

const priorityColors = {
  high: "border-red-500/50 bg-red-50 dark:bg-red-500/10",
  medium: "border-amber-500/50 bg-amber-50 dark:bg-amber-500/10",
  low: "border-blue-500/50 bg-blue-50 dark:bg-blue-500/10",
};

export function TaxVatCard({
  totalCollected,
  totalRemitted,
  pendingRemittance,
  countries,
  complianceAlerts,
  showViewMore = true,
}: TaxVatCardProps) {
  return (
    <Card className="overflow-hidden p-0">
      <div className="border-border/30 flex items-center justify-between border-b px-5 py-4">
        <div className="flex items-center gap-2">
          <Globe className="text-muted-foreground size-4" />
          <h3 className="text-foreground text-sm font-semibold">
            Global Tax / VAT
          </h3>
        </div>
        {showViewMore ? (
          <Link
            className="text-muted-foreground hover:text-foreground text-xs font-medium"
            href="/admin/tax-compliance"
          >
            View all →
          </Link>
        ) : null}
      </div>

      <div className="space-y-4 p-5">
        {/* Summary */}
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-muted/50 rounded-lg p-3">
            <div className="text-foreground text-sm font-bold tabular-nums">
              {"$"}
              {(totalCollected / 1000).toFixed(1)}K
            </div>
            <div className="text-muted-foreground text-[10px]">Collected</div>
          </div>
          <div className="bg-muted/50 rounded-lg p-3">
            <div className="text-sm font-bold text-emerald-600 tabular-nums">
              {"$"}
              {(totalRemitted / 1000).toFixed(1)}K
            </div>
            <div className="text-muted-foreground text-[10px]">Remitted</div>
          </div>
          <div className="bg-muted/50 rounded-lg p-3">
            <div className="text-sm font-bold text-amber-600 tabular-nums">
              {"$"}
              {(pendingRemittance / 1000).toFixed(1)}K
            </div>
            <div className="text-muted-foreground text-[10px]">Pending</div>
          </div>
        </div>

        {/* Compliance Alerts */}
        {complianceAlerts.length > 0 && (
          <div className="space-y-2">
            {complianceAlerts.map((alert) => (
              <div
                className={cn(
                  "rounded-lg border p-2.5",
                  priorityColors[alert.priority]
                )}
                key={alert.country}
              >
                <div className="flex items-start justify-between">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-foreground text-xs font-medium">
                      {alert.country}
                    </span>
                    <span className="text-muted-foreground text-[10px]">
                      {alert.message}
                    </span>
                  </div>
                  <span className="text-foreground text-xs font-medium tabular-nums">
                    {"$"}
                    {alert.amount.toLocaleString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Country List */}
        <div className="space-y-2">
          <span className="text-muted-foreground text-xs">By Country</span>
          <div className="max-h-[180px] space-y-1.5 overflow-y-auto">
            {countries.slice(0, 5).map((country) => (
              <div
                className="bg-muted/30 flex items-center justify-between rounded-lg px-3 py-2"
                key={country.code}
              >
                <div className="flex items-center gap-2">
                  <span className="text-base">{country.flag}</span>
                  <span className="text-foreground text-xs">
                    {country.name}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground text-xs tabular-nums">
                    {"$"}
                    {(country.collected / 1000).toFixed(1)}K
                  </span>
                  <div
                    className={cn(
                      "size-2 rounded-full",
                      statusColors[country.status]
                    )}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
}
