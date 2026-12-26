import Link from "next/link";
import { Price } from "@/components/storefront/price";
import { ProductBox } from "@/components/storefront/product-box";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { Prices } from "../../../convex/lib/prices";
import styles from "./shelves.module.css";

export interface ShelfProduct {
  _id: string;
  category: string;
  compareAtPrice?: number;
  coverUrl?: string;
  name: string;
  price: number;
  priceNgn?: number;
  prices?: Prices;
  slug: string;
  storeName?: string;
}

/** The paint of the shelf and of the words on it, as CSS colours. */
export interface Rail {
  ink?: string;
  paint: string;
}

const railStyle = (rail?: Rail) =>
  rail
    ? ({
        "--ink": rail.ink ?? "var(--tint-foreground)",
        "--rail": rail.paint,
      } as React.CSSProperties)
    : undefined;

/**
 * Real products standing on shelves. `rail` paints the shelf, and `free` leaves
 * a marked space at the end for whoever sells next.
 */
export function Shelves({
  className,
  free = false,
  products,
  rail,
}: {
  className?: string;
  free?: boolean;
  products: ShelfProduct[];
  rail?: Rail;
}) {
  return (
    <ul
      className={cn(
        styles.shelves,
        !products.some(({ storeName }) => storeName) && styles.short,
        className
      )}
      style={railStyle(rail)}
    >
      {products.map((product) => (
        <li key={product._id}>
          <Link className={styles.place} href={`/products/${product.slug}`}>
            <span className={styles.stand}>
              <ProductBox
                category={product.category}
                coverUrl={product.coverUrl}
                name={product.name}
              />
            </span>
            <span className={styles.label}>
              <span className="text-label truncate">{product.name}</span>
              {product.storeName ? (
                <span className="text-body-sm truncate">
                  {product.storeName}
                </span>
              ) : null}
              <span className="text-body-sm mt-auto">
                <Price
                  compareAtPrice={product.compareAtPrice}
                  price={product.price}
                  priceNgn={product.priceNgn}
                  prices={product.prices}
                />
              </span>
            </span>
          </Link>
        </li>
      ))}
      {free ? (
        <li>
          <Link className={styles.place} href="/signup">
            <span className={styles.stand}>
              <span
                className={cn(styles.free, "font-display text-title-2 p-4")}
              >
                Yours here?
              </span>
            </span>
            <span className={cn(styles.label, "text-label")}>
              Start selling
            </span>
          </Link>
        </li>
      ) : null}
    </ul>
  );
}

/** The same shelves before the products arrive. */
export function ShelvesSkeleton({ rail }: { rail?: Rail }) {
  return (
    <div aria-busy="true">
      <span className="sr-only">Loading products</span>
      <ul aria-hidden className={styles.shelves} style={railStyle(rail)}>
        {["one", "two", "three", "four"].map((key) => (
          <li key={key}>
            <span className={styles.stand}>
              <Skeleton className="ms-[5%] aspect-square w-[78%]" />
            </span>
            <span className={styles.label} />
          </li>
        ))}
      </ul>
    </div>
  );
}
