"use client";

import { PlusIcon as Plus } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import type { DashboardProduct } from "@/components/dashboard/products/columns";
import { StatusBadge } from "@/components/shared/status-badge";
import { ProductBox } from "@/components/storefront/product-box";
import { formatMoney } from "@/lib/seller-stats";
import { cn } from "@/lib/utils";
import styles from "./product-shelves.module.css";

/** The seller's products as they'd stand in a shop. Drafts are still faint. */
export function ProductShelves({
  products,
  withFreeSpot,
}: {
  products: DashboardProduct[];
  /** Ends with an empty spot that adds a product. */
  withFreeSpot: boolean;
}) {
  return (
    <ul className={cn(styles.shelves, "text-tint-foreground")}>
      {products.map((product) => (
        <li key={product.id}>
          <Link
            className={styles.place}
            href={`/sell/products?product=${product.id}`}
            scroll={false}
          >
            <span
              className={cn(
                styles.stand,
                product.status !== "active" && styles.faint
              )}
            >
              <ProductBox
                category={product.category}
                coverUrl={product.image}
                name={product.name}
              />
            </span>
            <span className={styles.rail}>
              <span className="text-body-sm truncate font-medium">
                {product.name}
              </span>
              <span className="text-body-sm flex items-center justify-between gap-2 tabular-nums">
                {formatMoney(Math.round(product.price * 100))}
                {product.status === "active" ? (
                  <span>{product.sales} sold</span>
                ) : (
                  <StatusBadge status={product.status} type="product" />
                )}
              </span>
            </span>
          </Link>
        </li>
      ))}
      {withFreeSpot ? (
        <li>
          <Link className={styles.place} href="/sell/products/new">
            <span className={styles.stand}>
              <span
                className={cn(
                  styles.free,
                  "text-foreground text-body-sm font-medium"
                )}
              >
                <Plus aria-hidden className="size-6" />
                New product
              </span>
            </span>
            <span className={styles.rail} />
          </Link>
        </li>
      ) : null}
    </ul>
  );
}
