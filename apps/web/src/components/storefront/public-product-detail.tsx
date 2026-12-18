"use client";

import {
  ArrowLeft,
  Check,
  Download,
  ExternalLink,
  ShoppingCart,
  Store,
  Tag,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/contexts/cart-context";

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
  sales: number;
  sellerName: string;
  slug: string;
  storeName?: string;
  storeSlug?: string;
  tags: string[];
}

interface PublicProductDetailProps {
  product: PublicProductDetailData;
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(value);
}

function getInitials(name: string) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  return initials || "ST";
}

function formatFileSize(fileSize: number) {
  const sizeInMb = fileSize / (1024 * 1024);
  if (sizeInMb >= 1) {
    return `${sizeInMb.toFixed(2)} MB`;
  }

  const sizeInKb = fileSize / 1024;
  return `${sizeInKb.toFixed(0)} KB`;
}

function getCategoryLabel(category: string) {
  const labels: Record<string, string> = {
    templates: "Templates",
    courses: "Courses",
    ebooks: "eBooks",
    software: "Software",
    design: "Design Assets",
    other: "Other",
  };

  return labels[category] ?? category;
}

export function PublicProductDetail({ product }: PublicProductDetailProps) {
  const { addItem, isInCart } = useCart();
  const inCart = isInCart(product._id);
  const compareAtPrice = product.compareAtPrice;
  const hasDiscount =
    compareAtPrice !== undefined && compareAtPrice > product.price;
  const discountPercentage =
    hasDiscount && compareAtPrice !== undefined
      ? Math.round(((compareAtPrice - product.price) / compareAtPrice) * 100)
      : null;
  const categoryLabel = getCategoryLabel(product.category);
  const galleryUrlsKey = product.galleryImages
    .map((image) => image.url ?? "")
    .join(",");
  const mediaItems = useMemo(
    () => [
      ...(product.coverUrl
        ? [
            {
              url: product.coverUrl,
              label: `${product.name} cover image`,
            },
          ]
        : []),
      ...product.galleryImages
        .filter((image) => image.url)
        .map((image) => ({
          url: image.url as string,
          label: image.fileName,
        })),
    ],
    [galleryUrlsKey, product.coverUrl, product.name]
  );
  const [selectedImage, setSelectedImage] = useState<string | null>(
    mediaItems[0]?.url ?? null
  );

  useEffect(() => {
    setSelectedImage(mediaItems[0]?.url ?? null);
  }, [mediaItems, product._id]);

  const details = [
    product.category ? `Category: ${categoryLabel}` : null,
    product.inventoryCount > 0
      ? `${product.inventoryCount} file${product.inventoryCount === 1 ? "" : "s"} included`
      : "No downloadable files attached",
    product.allowCustomPrice
      ? "Custom pricing available"
      : "Fixed price purchase",
  ].filter((item): item is string => Boolean(item));

  const handleAddToCart = () => {
    addItem({
      id: product._id,
      name: product.name,
      price: product.price,
      seller: product.sellerName,
      image: product.coverUrl,
    });
  };

  return (
    <section className="relative w-full overflow-hidden px-4 py-12 sm:px-6 lg:px-8">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top,rgba(139,92,246,0.14),transparent_30%),radial-gradient(circle_at_bottom_right,rgba(6,182,212,0.10),transparent_26%)]" />

      <div className="mx-auto max-w-6xl">
        <Link
          className="text-muted-foreground hover:text-foreground mb-8 inline-flex items-center gap-2 text-sm transition-colors"
          href="/"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to products
        </Link>

        <div className="grid gap-12 lg:grid-cols-2">
          <div>
            <div className="border-border bg-card shadow-primary-violet/5 aspect-video overflow-hidden rounded-2xl border shadow-lg">
              {selectedImage ? (
                <img
                  alt={product.name}
                  className="h-full w-full object-cover"
                  src={selectedImage}
                />
              ) : (
                <div className="from-primary-violet-100 via-background to-accent-teal/10 text-muted-foreground flex h-full items-center justify-center bg-gradient-to-br">
                  <span className="text-6xl">{getInitials(product.name)}</span>
                </div>
              )}
            </div>

            {mediaItems.length > 1 ? (
              <div className="mt-4 grid grid-cols-4 gap-3">
                {mediaItems.map((image) => {
                  const isSelected = image.url === selectedImage;
                  return (
                    <button
                      className={`overflow-hidden rounded-2xl border transition ${
                        isSelected
                          ? "border-primary-violet shadow-primary-violet/15 shadow-md"
                          : "border-border hover:border-primary-violet/40"
                      }`}
                      key={`${image.url}-${image.label}`}
                      onClick={() => setSelectedImage(image.url)}
                      type="button"
                    >
                      <img
                        alt={image.label}
                        className="aspect-square h-full w-full object-cover"
                        src={image.url}
                      />
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>

          <div className="space-y-6">
            <div className="space-y-3">
              <div className="text-muted-foreground flex flex-wrap items-center gap-2 text-sm">
                {product.category ? (
                  <span className="border-primary-violet/20 bg-primary-violet-100 text-primary-violet-700 rounded-full border px-2.5 py-1 font-medium">
                    {categoryLabel}
                  </span>
                ) : null}
                <span className="bg-primary-violet-100 text-primary-violet-700 rounded-full px-2.5 py-1 font-medium">
                  Active
                </span>
                <span>{product.sales.toLocaleString()} sales</span>
                <span>Instant access</span>
              </div>

              <h1 className="text-foreground text-3xl font-bold tracking-tight">
                {product.name}
              </h1>

              <p className="text-muted-foreground text-lg leading-relaxed">
                {product.description}
              </p>
            </div>

            <div>
              {product.storeSlug ? (
                <Link
                  className="group border-border bg-card hover:border-primary-violet/30 hover:shadow-primary-violet/10 block overflow-hidden rounded-2xl border transition-all hover:-translate-y-0.5 hover:shadow-lg"
                  href={`/store/${product.storeSlug}`}
                >
                  <div className="bg-[linear-gradient(135deg,rgba(139,92,246,0.14),rgba(6,182,212,0.08))] p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-muted-foreground inline-flex items-center gap-2 rounded-full border border-white/60 bg-white/80 px-3 py-1 text-[11px] tracking-[0.18em] uppercase">
                        <Store className="h-3.5 w-3.5" />
                        Storefront
                      </span>
                      <ExternalLink className="text-muted-foreground h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="bg-primary-violet flex h-12 w-12 items-center justify-center rounded-2xl text-sm font-semibold text-white shadow-sm">
                        {getInitials(product.sellerName)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-foreground truncate text-base font-semibold">
                          {product.storeName ?? product.sellerName}
                        </p>
                        <p className="text-muted-foreground truncate text-sm">
                          by {product.sellerName}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between px-4 py-3 text-sm">
                    <span className="text-muted-foreground">
                      Explore the full seller page
                    </span>
                    <span className="text-primary-violet font-medium">
                      Visit store
                    </span>
                  </div>
                </Link>
              ) : (
                <div className="border-border bg-card flex items-center gap-3 rounded-xl border p-3">
                  <div className="bg-primary-violet flex h-10 w-10 items-center justify-center rounded-full text-sm font-semibold text-white">
                    {getInitials(product.sellerName)}
                  </div>
                  <div>
                    <p className="text-foreground text-sm font-medium">
                      {product.sellerName}
                    </p>
                    <p className="text-muted-foreground text-xs">
                      Store link unavailable
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-baseline gap-3">
              <span className="text-foreground text-4xl font-bold">
                {formatCurrency(product.price)}
              </span>
              {hasDiscount ? (
                <>
                  <span className="text-muted-foreground text-xl line-through">
                    {formatCurrency(compareAtPrice)}
                  </span>
                  <span className="bg-accent-teal/10 text-accent-teal rounded-full px-2 py-0.5 text-sm font-medium">
                    {discountPercentage}% off
                  </span>
                </>
              ) : null}
            </div>

            <div className="flex gap-3">
              {inCart ? (
                <Button
                  asChild
                  className="bg-accent-strong hover:bg-accent-strong/90 text-accent-foreground h-12 flex-1 gap-2 rounded-full"
                >
                  <Link href="/cart">
                    <Check className="h-4 w-4" />
                    In Cart - View Cart
                  </Link>
                </Button>
              ) : (
                <Button
                  className="h-12 flex-1 gap-2 rounded-full"
                  onClick={handleAddToCart}
                >
                  <ShoppingCart className="h-4 w-4" />
                  Add to Cart
                </Button>
              )}
            </div>

            <div className="border-border bg-card rounded-2xl border p-6">
              <h2 className="text-foreground mb-4 font-semibold">
                Product details
              </h2>
              <ul className="space-y-3">
                {details.map((detail) => (
                  <li
                    className="text-muted-foreground flex items-center gap-3"
                    key={detail}
                  >
                    <Store className="text-primary-violet h-4 w-4" />
                    {detail}
                  </li>
                ))}
              </ul>
            </div>

            {product.files.length > 0 ? (
              <div className="border-border bg-card rounded-2xl border p-6">
                <h2 className="text-foreground mb-4 font-semibold">
                  Included files
                </h2>
                <ul className="space-y-3">
                  {product.files.map((file) => (
                    <li
                      className="border-border/60 bg-muted/20 flex items-center justify-between gap-3 rounded-xl border px-4 py-3"
                      key={`${file.fileName}-${file.fileSize}`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="bg-primary-violet-100 text-primary-violet-700 flex h-9 w-9 items-center justify-center rounded-full">
                          <Download className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-foreground truncate text-sm font-medium">
                            {file.fileName}
                          </p>
                          <p className="text-muted-foreground text-xs">
                            {file.mimeType ?? "File"}
                          </p>
                        </div>
                      </div>
                      <span className="text-muted-foreground shrink-0 text-xs">
                        {formatFileSize(file.fileSize)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {product.tags.length > 0 ? (
              <div className="border-border bg-card rounded-2xl border p-6">
                <h2 className="text-foreground mb-4 font-semibold">Tags</h2>
                <div className="flex flex-wrap gap-2">
                  {product.tags.map((tag) => (
                    <span
                      className="border-border bg-muted/40 text-muted-foreground inline-flex items-center gap-1 rounded-full border px-3 py-1 text-sm"
                      key={tag}
                    >
                      <Tag className="h-3.5 w-3.5" />
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
