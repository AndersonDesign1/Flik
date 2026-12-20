"use client";

import {
  ChartBarIcon as BarChart3,
  ClockIcon as Clock,
  ArrowSquareOutIcon as ExternalLink,
  TrendDownIcon as TrendingDown,
  TrendUpIcon as TrendingUp,
} from "@phosphor-icons/react/ssr";
import { useEffect, useState } from "react";
import { CopySwapIcon } from "@/components/ui/animated-icon";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface PageData {
  avgTime: string;
  bounceRate: string;
  path: string;
  title: string;
  trend: string;
  views: string;
}

interface PageDetailProps {
  page: PageData;
}

export function PageDetail({ page }: PageDetailProps) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) {
      return;
    }
    const timer = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(timer);
  }, [copied]);

  const trendUp = page.trend.startsWith("+");

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Header */}
      <div className="border-border/40 flex-shrink-0 border-b pb-6">
        <h2 className="text-foreground truncate text-lg font-semibold tracking-tight">
          {page.title}
        </h2>
        <div className="mt-1 flex items-center gap-2">
          <p className="text-muted-foreground font-mono text-sm">{page.path}</p>
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium",
              trendUp
                ? "border-emerald-200 bg-emerald-50 text-emerald-600 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-400"
                : "border-red-200 bg-red-50 text-red-600 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-400"
            )}
          >
            {trendUp ? (
              <TrendingUp className="h-3 w-3" />
            ) : (
              <TrendingDown className="h-3 w-3" />
            )}
            {page.trend}
          </span>
        </div>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 space-y-6 overflow-y-auto py-6">
        {/* Views Card */}
        <div className="border-border/40 rounded-xl border bg-gradient-to-br from-blue-50 to-indigo-50/50 p-5 dark:from-blue-500/5 dark:to-indigo-500/5">
          <span className="text-sm font-medium text-blue-600 dark:text-blue-400">
            Total Views
          </span>
          <div className="mt-2 text-3xl font-bold tracking-tight text-blue-700 tabular-nums dark:text-blue-300">
            {page.views}
          </div>
        </div>

        {/* Metrics */}
        <div className="space-y-3">
          <h3 className="text-muted-foreground text-xs font-medium tracking-wider uppercase">
            Performance Metrics
          </h3>
          <div className="divide-border/40 border-border/40 bg-card divide-y rounded-xl border">
            <div className="flex items-center justify-between p-4">
              <div className="text-muted-foreground flex items-center gap-2.5">
                <BarChart3 className="h-4 w-4" />
                <span className="text-sm">Bounce rate</span>
              </div>
              <span className="text-foreground text-sm font-medium">
                {page.bounceRate}
              </span>
            </div>
            <div className="flex items-center justify-between p-4">
              <div className="text-muted-foreground flex items-center gap-2.5">
                <Clock className="h-4 w-4" />
                <span className="text-sm">Avg. Time on Page</span>
              </div>
              <span className="text-foreground text-sm font-medium">
                {page.avgTime}
              </span>
            </div>
            <div className="flex items-center justify-between p-4">
              <div className="text-muted-foreground flex items-center gap-2.5">
                {trendUp ? (
                  <TrendingUp className="h-4 w-4" />
                ) : (
                  <TrendingDown className="h-4 w-4" />
                )}
                <span className="text-sm">Trend</span>
              </div>
              <span
                className={cn(
                  "text-sm font-medium",
                  trendUp
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-red-500"
                )}
              >
                {page.trend} vs last period
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="border-border/40 flex-shrink-0 space-y-3 border-t pt-6">
        <Button
          className="w-full gap-2"
          onClick={() => window.open(page.path, "_blank")}
          size="lg"
        >
          <ExternalLink className="h-4 w-4" />
          View Page
        </Button>
        <Button
          className="w-full gap-2"
          onClick={async () => {
            await navigator.clipboard.writeText(page.path);
            setCopied(true);
          }}
          size="lg"
          variant="outline"
        >
          <CopySwapIcon copied={copied} />
          <span aria-live="polite">{copied ? "Copied" : "Copy path"}</span>
        </Button>
      </div>
    </div>
  );
}
