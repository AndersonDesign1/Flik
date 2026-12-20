"use client";

import {
  ArrowUpRightIcon as ArrowUpRight,
  CrownIcon as Crown,
  TrendDownIcon as TrendingDown,
  TrendUpIcon as TrendingUp,
} from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface TopPerformer {
  avatar: string;
  category: string;
  gmv: number;
  id: string;
  name: string;
  products: number;
  revenue: number;
  sales: number;
  trend: number;
}

interface TopPerformersCardProps {
  performers: TopPerformer[];
}

const RANK_COLORS = ["bg-amber-500", "bg-slate-400", "bg-amber-700"];

function getRankColor(index: number) {
  return RANK_COLORS[index] ?? "bg-primary-violet";
}

function PerformerRow({
  performer,
  index,
}: {
  performer: TopPerformer;
  index: number;
}) {
  const isTopThree = index < 3;
  const trendPositive = performer.trend >= 0;

  return (
    <div className="hover:bg-muted/50 flex items-center justify-between px-5 py-3 transition-colors">
      <div className="flex items-center gap-3">
        <div className="relative">
          <div
            className={cn(
              "flex size-9 items-center justify-center rounded-full text-sm font-medium text-white",
              getRankColor(index)
            )}
          >
            {performer.avatar}
          </div>
          {isTopThree && (
            <div
              className={cn(
                "absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full text-[10px] font-bold text-white",
                getRankColor(index)
              )}
            >
              {index + 1}
            </div>
          )}
        </div>
        <div className="flex flex-col gap-0.5">
          <p className="text-foreground text-sm font-medium">
            {performer.name}
          </p>
          <p className="text-muted-foreground text-[10px]">
            {performer.products} products • {performer.category}
          </p>
        </div>
      </div>
      <div className="flex flex-col items-end gap-0.5">
        <p className="text-foreground text-sm font-semibold tabular-nums">
          {"$"}
          {(performer.gmv / 1000).toFixed(1)}K
        </p>
        <div
          className={cn(
            "flex items-center gap-0.5 text-[10px]",
            trendPositive ? "text-emerald-500" : "text-red-500"
          )}
        >
          {trendPositive ? (
            <TrendingUp className="size-3" />
          ) : (
            <TrendingDown className="size-3" />
          )}
          <span className="tabular-nums">
            {trendPositive ? "+" : ""}
            {performer.trend}%
          </span>
        </div>
      </div>
    </div>
  );
}

export function TopPerformersCard({ performers }: TopPerformersCardProps) {
  return (
    <Card className="overflow-hidden p-0">
      <div className="border-border/30 flex items-center justify-between border-b px-5 py-4">
        <div className="flex items-center gap-2">
          <Crown className="size-4 text-amber-500" />
          <h3 className="text-foreground text-sm font-semibold">
            Top Performers
          </h3>
        </div>
        <Link
          className="text-muted-foreground hover:text-foreground flex items-center gap-1 text-xs font-medium"
          href="/admin/sellers"
        >
          View all
          <ArrowUpRight className="size-3" />
        </Link>
      </div>

      <div className="divide-border/30 divide-y">
        {performers.slice(0, 5).map((performer, index) => (
          <PerformerRow
            index={index}
            key={performer.id}
            performer={performer}
          />
        ))}
      </div>
    </Card>
  );
}
