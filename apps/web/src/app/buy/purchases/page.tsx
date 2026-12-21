"use client";

import { ReceiptIcon as Receipt } from "@phosphor-icons/react/ssr";
import { useQuery } from "convex/react";
import Link from "next/link";
import { OrderRow } from "@/components/buy/order-row";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "../../../../convex/_generated/api";

export default function PurchasesPage() {
  const orders = useQuery(api.payments.listMyOrders);

  if (orders === undefined) {
    return (
      <div aria-busy className="flex flex-col gap-2">
        <span className="sr-only" role="status">
          Loading your purchases…
        </span>
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <EmptyState
        action={
          <Button asChild variant="outline">
            <Link href="/categories">Explore Flik</Link>
          </Button>
        }
        description="Every order you pay for shows up here, with what it cost."
        icon={Receipt}
        title="No purchases yet"
        tone="blue"
      />
    );
  }

  return (
    <Card padding="none">
      <ul className="divide-border divide-y">
        {orders.map((order) => (
          <OrderRow key={order._id} order={order} />
        ))}
      </ul>
    </Card>
  );
}
