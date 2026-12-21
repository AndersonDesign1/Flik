"use client";

import { ArrowLeftIcon as ArrowLeft } from "@phosphor-icons/react/ssr";
import { useState } from "react";
import { ProductKindTile } from "@/components/shared/product-kind-tile";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useProductCategories } from "@/hooks/use-product-categories";
import type { CustomerSummary, Sale } from "@/lib/seller-stats";
import { formatMoney, orderNumber } from "@/lib/seller-stats";
import { PanelSection, SaleDetail } from "./sale-detail";

const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

function initials(name: string) {
  const letters = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "");
  return letters.join("") || "?";
}

function productNames(sale: Sale) {
  const [first, ...rest] = sale.items;
  if (!first) {
    return "Order";
  }
  return rest.length > 0 ? `${first.name} and ${rest.length} more` : first.name;
}

/** Orders shown at first, and added by each Show more. */
const ORDER_PAGE = 25;

/**
 * One customer in the side panel: who they are, what they spent and their
 * orders. An order opens in the same panel, with a way back.
 */
export function CustomerDetail({
  customer,
  onOpenOrder,
  openOrderId,
  sales,
}: {
  customer: CustomerSummary;
  onOpenOrder: (orderId: string | null) => void;
  openOrderId: string | null;
  sales: Sale[];
}) {
  const [shown, setShown] = useState(ORDER_PAGE);
  const categories = useProductCategories();
  const openOrder = openOrderId
    ? sales.find((sale) => sale.orderId === openOrderId)
    : undefined;

  if (openOrder) {
    return (
      <div className="flex flex-col gap-4">
        <div>
          <Button onClick={() => onOpenOrder(null)} variant="ghost">
            <ArrowLeft aria-hidden className="size-4" />
            Back to {customer.name}
          </Button>
        </div>
        <SaleDetail sale={openOrder} />
      </div>
    );
  }

  const facts = [
    { label: "Orders", value: customer.orders.toLocaleString() },
    { label: "Spent", value: formatMoney(customer.spentMinor) },
    { label: "Since", value: dateFormat.format(customer.firstOrderAt) },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-4">
        <Avatar size="lg">
          <AvatarFallback tone="brand">
            {initials(customer.name)}
          </AvatarFallback>
        </Avatar>
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="text-title-2 truncate">{customer.name}</h2>
          {customer.email ? (
            <a
              className="text-body-sm text-muted-foreground hover:text-foreground truncate"
              href={`mailto:${customer.email}`}
            >
              {customer.email}
            </a>
          ) : null}
        </div>
      </div>

      <Card>
        <dl className="grid grid-cols-3 gap-4">
          {facts.map((fact) => (
            <div className="flex min-w-0 flex-col gap-1" key={fact.label}>
              <dt className="text-caption text-muted-foreground">
                {fact.label}
              </dt>
              <dd className="text-body-sm truncate font-medium tabular-nums">
                {fact.value}
              </dd>
            </div>
          ))}
        </dl>
      </Card>

      <PanelSection title={sales.length === 1 ? "Order" : "Orders"}>
        <Card padding="none">
          <ul className="divide-border divide-y">
            {sales.slice(0, shown).map((sale) => (
              <li key={sale.orderId}>
                <Button
                  onClick={() => onOpenOrder(sale.orderId)}
                  size="row"
                  variant="ghost"
                >
                  <ProductKindTile
                    category={categories.get(sale.items[0]?.productId ?? "")}
                  />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="text-body-sm truncate font-medium">
                      {productNames(sale)}
                    </span>
                    <span className="text-caption text-muted-foreground">
                      {orderNumber(sale.orderId)} ·{" "}
                      {dateFormat.format(sale.paidAt)}
                    </span>
                  </span>
                  <span className="text-body-sm font-medium tabular-nums">
                    {formatMoney(sale.amountMinor, sale.currency)}
                  </span>
                </Button>
              </li>
            ))}
          </ul>
        </Card>
        {sales.length > shown ? (
          <Button
            onClick={() => setShown((count) => count + ORDER_PAGE)}
            variant="outline"
          >
            Show {Math.min(ORDER_PAGE, sales.length - shown)} more
          </Button>
        ) : null}
      </PanelSection>
    </div>
  );
}
