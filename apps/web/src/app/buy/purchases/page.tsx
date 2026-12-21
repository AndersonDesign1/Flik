"use client";

import { ReceiptIcon as Receipt } from "@phosphor-icons/react/ssr";
import { useQuery } from "convex/react";
import Link from "next/link";
import { OrderRow } from "@/components/buy/order-row";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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
      <Card>
        <div className="flex flex-col items-center gap-3 text-center">
          <Receipt aria-hidden className="text-muted-foreground size-8" />
          <p className="text-foreground font-medium">No purchases yet</p>
          <p className="text-muted-foreground text-body-sm text-pretty">
            Orders you pay for show up here with their receipts.
          </p>
          <Button asChild variant="outline">
            <Link href="/">Browse Flik</Link>
          </Button>
        </div>
      </Card>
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
