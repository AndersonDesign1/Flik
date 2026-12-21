"use client";

import {
  NotePencilIcon as Edit,
  ArrowSquareOutIcon as ExternalLink,
} from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { PanelSection } from "@/components/dashboard/live/sale-detail";
import type { DashboardProduct } from "@/components/dashboard/products/columns";
import { ProductKindTile } from "@/components/shared/product-kind-tile";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { kindLabel } from "@/lib/product-kind";

const money = new Intl.NumberFormat("en-US", {
  currency: "USD",
  style: "currency",
});

/** One product in the side panel: what it costs, how it sells, what's next. */
export function ProductDetail({ product }: { product: DashboardProduct }) {
  const facts = [
    {
      label: "Price",
      value: product.price === 0 ? "Free" : money.format(product.price),
    },
    { label: "Sales", value: product.sales.toLocaleString() },
    { label: "Files", value: product.inventory.toLocaleString() },
  ];
  const canView = Boolean(product.storeSlug) && product.status === "active";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start gap-4">
        <ProductKindTile category={product.category} size="md" />
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="text-title-2 text-pretty">{product.name}</h2>
          <p className="text-body-sm text-muted-foreground flex flex-wrap items-center gap-2">
            {kindLabel(product.category)}
            <StatusBadge status={product.status} type="product" />
          </p>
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

      <PanelSection title="Link">
        <p className="text-body-sm text-muted-foreground font-mono break-all">
          /products/{product.slug}
        </p>
        {product.storeSlug && !canView ? (
          <p className="text-body-sm text-muted-foreground text-pretty">
            Publish it to open its page.
          </p>
        ) : null}
        {product.storeSlug ? null : (
          <p className="text-body-sm text-muted-foreground text-pretty">
            Finish setting up your store to give it a page.
          </p>
        )}
      </PanelSection>

      <div className="flex flex-wrap gap-2">
        {product.status === "archived" ? null : (
          <Button asChild>
            <Link href={`/sell/products/${product.slug}/edit`}>
              <Edit aria-hidden className="size-4" />
              Edit product
            </Link>
          </Button>
        )}
        {canView ? (
          <Button asChild variant="outline">
            <Link href={`/products/${product.slug}`}>
              <ExternalLink aria-hidden className="size-4" />
              View product page
            </Link>
          </Button>
        ) : null}
        {product.storeSlug ? null : (
          <Button asChild variant="outline">
            <Link href="/sell/start">Finish store setup</Link>
          </Button>
        )}
      </div>
    </div>
  );
}
