import Link from "next/link";
import { DEPARTMENTS } from "@/components/browse/departments";
import { CurrencySwitch, Price } from "@/components/storefront/price";
import { ProductBox } from "@/components/storefront/product-box";
import { ProductBuyActions } from "@/components/storefront/product-buy-actions";
import { Button } from "@/components/ui/button";
import { categoryName } from "@/lib/catalog";
import { productKind } from "@/lib/product-kind";
import { cn } from "@/lib/utils";
import type { Prices } from "../../../convex/lib/prices";
import styles from "./product-page.module.css";

export interface PublicProductDetailData {
  _id: string;
  allowCustomPrice: boolean;
  category: string;
  compareAtPrice?: number;
  coverUrl?: string;
  description: string;
  files: Array<{
    fileName: string;
    fileSize: number;
    mimeType?: string;
  }>;
  galleryImages: Array<{
    fileName: string;
    fileSize: number;
    mimeType?: string;
    url?: string;
  }>;
  inventoryCount: number;
  name: string;
  price: number;
  priceNgn?: number;
  prices?: Prices;
  sales: number;
  sellerName: string;
  slug: string;
  storeName?: string;
  storeSlug?: string;
  tags: string[];
}

const MB = 1024 * 1024;

function sizeOf(bytes: number) {
  return bytes >= MB
    ? `${(bytes / MB).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/** One product: the box on its shelf, and what's in it. */
export function PublicProductDetail({
  product,
}: {
  product: PublicProductDetailData;
}) {
  const kind = productKind(product.category);
  const pictures = product.galleryImages.filter(({ url }) => url);
  const store = product.storeName ?? product.sellerName;

  return (
    <>
      <section className={styles.page}>
        <div
          className={cn(
            styles.place,
            DEPARTMENTS[kind].ground,
            "text-tint-foreground"
          )}
        >
          <div className={styles.stand}>
            <ProductBox
              category={product.category}
              coverUrl={product.coverUrl}
              name={product.name}
            />
          </div>
          <div aria-hidden className={styles.board} />
        </div>

        <div className={cn(styles.side, "bg-background relative")}>
          <div className="flex flex-col gap-4">
            <p className="text-body-sm text-muted-foreground">
              <Link
                className="hover:text-foreground underline-offset-4 hover:underline"
                href={`/categories/${kind}`}
              >
                {categoryName(kind)}
              </Link>
              {product.sales > 0
                ? `, ${product.sales.toLocaleString()} sold`
                : null}
            </p>
            <h1 className="font-display text-display-lg xl:text-display-xl text-balance break-words">
              {product.name}
            </h1>
            <p className="text-body-lg text-muted-foreground max-w-prose text-pretty break-words whitespace-pre-line">
              {product.description}
            </p>
          </div>

          <div className="flex flex-col items-start gap-4">
            <p className="text-display-md">
              <Price
                compareAtPrice={product.compareAtPrice}
                price={product.price}
                priceNgn={product.priceNgn}
                prices={product.prices}
              />
            </p>
            <CurrencySwitch products={[product]} />
            <ProductBuyActions
              product={{
                category: product.category,
                id: product._id,
                image: product.coverUrl,
                name: product.name,
                price: product.price,
                priceNgn: product.priceNgn,
                prices: product.prices,
                seller: product.sellerName,
              }}
            />
          </div>

          {product.files.length > 0 ? (
            <div className="flex max-w-prose flex-col gap-2">
              <h2 className="text-title-2">In the box</h2>
              <ul className={styles.files}>
                {product.files.map(({ fileName, fileSize }) => (
                  <li
                    className="border-border text-body-sm border-b"
                    key={`${fileName}-${fileSize}`}
                  >
                    <span className="truncate">{fileName}</span>
                    <span className="text-muted-foreground tabular-nums">
                      {sizeOf(fileSize)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="flex max-w-prose items-center justify-between gap-4">
            <p className="text-body-sm min-w-0">
              <span className="text-muted-foreground">Made by </span>
              <span className="font-medium break-words">{store}</span>
            </p>
            {product.storeSlug ? (
              <Button asChild variant="outline">
                <Link href={`/store/${product.storeSlug}`}>
                  Visit the store
                </Link>
              </Button>
            ) : null}
          </div>

          {product.tags.length > 0 ? (
            <p className="text-body-sm text-muted-foreground max-w-prose text-pretty">
              Tagged {product.tags.join(", ")}
            </p>
          ) : null}
        </div>
      </section>

      {pictures.length > 0 ? (
        <section
          aria-label="More pictures"
          className={cn(styles.pictures, "bg-background relative")}
        >
          {pictures.map(({ fileName, url }, index) => (
            // biome-ignore lint/performance/noImgElement: pictures come from file storage on another host.
            // biome-ignore lint/correctness/useImageSize: they keep their own shape.
            <img
              alt={`${product.name}, ${index + 1} of ${pictures.length}`}
              key={`${url}-${fileName}`}
              loading="lazy"
              src={url}
            />
          ))}
        </section>
      ) : null}
    </>
  );
}
