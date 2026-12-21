import Image from "next/image";
import Link from "next/link";
import { ProductKindTile } from "@/components/shared/product-kind-tile";
import { Card } from "@/components/ui/card";
import { kindLabel } from "@/lib/product-kind";

export interface CatalogProduct {
  _id: string;
  category: string;
  compareAtPrice?: number;
  coverUrl?: string;
  name: string;
  price: number;
  sales: number;
  slug: string;
  storeName: string;
}

const money = new Intl.NumberFormat("en-US", {
  currency: "USD",
  style: "currency",
});

function formatPrice(price: number) {
  return price === 0 ? "Free" : money.format(price);
}

/** One product in a browse grid: cover, name, store and price. */
export function CatalogCard({ product }: { product: CatalogProduct }) {
  const onSale =
    product.compareAtPrice !== undefined &&
    product.compareAtPrice > product.price;
  return (
    <Link
      className="group focus-visible:ring-ring rounded-xl outline-none focus-visible:ring-2"
      href={`/products/${product.slug}`}
    >
      <Card padding="none">
        <div className="bg-muted relative flex aspect-[4/3] items-center justify-center">
          {product.coverUrl ? (
            <Image
              alt=""
              className="object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none"
              fill
              sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
              src={product.coverUrl}
              // Covers come from file storage on another host.
              unoptimized
            />
          ) : (
            <ProductKindTile category={product.category} size="md" />
          )}
        </div>
        <div className="flex flex-col gap-1 p-4">
          <p className="text-overline text-muted-foreground font-mono tracking-[0.08em] uppercase">
            {kindLabel(product.category)}
          </p>
          <h2 className="text-body font-medium text-pretty">{product.name}</h2>
          <p className="text-body-sm text-muted-foreground">
            by {product.storeName}
          </p>
          <p className="text-body-sm mt-2 flex items-baseline gap-2 tabular-nums">
            <span className="font-medium">{formatPrice(product.price)}</span>
            {onSale ? (
              <span className="text-muted-foreground line-through">
                {money.format(product.compareAtPrice ?? 0)}
              </span>
            ) : null}
          </p>
        </div>
      </Card>
    </Link>
  );
}
