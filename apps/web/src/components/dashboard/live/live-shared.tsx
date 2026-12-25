import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function DashboardSkeleton() {
  return (
    <div aria-busy className="flex flex-col gap-6">
      <span className="sr-only" role="status">
        Loading your sales…
      </span>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {["metric-1", "metric-2", "metric-3", "metric-4"].map((key) => (
          <Skeleton className="h-28 rounded-xl" key={key} />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Skeleton className="h-80 rounded-xl lg:col-span-2" />
        <Skeleton className="h-80 rounded-xl" />
      </div>
      <Skeleton className="h-96 rounded-xl" />
    </div>
  );
}

export function NoStoreYet() {
  return (
    <Card className="flex flex-col items-center gap-3 p-10 text-center">
      <p className="text-foreground font-medium text-pretty">
        Open your store first
      </p>
      <p className="text-muted-foreground max-w-sm text-sm text-pretty">
        Once your store is open and someone buys from it, your sales, customers
        and earnings show up here.
      </p>
      <Button asChild>
        <Link href="/sell/start">Start selling</Link>
      </Button>
    </Card>
  );
}

export function TruncatedNote() {
  return (
    <p className="text-muted-foreground text-xs text-pretty">
      Showing your 1,000 most recent sales. Older sales are still in your Bachs
      balance and payouts.
    </p>
  );
}
