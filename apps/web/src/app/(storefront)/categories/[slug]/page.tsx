"use client";

import {
  ArrowLeftIcon as ArrowLeft,
  PackageIcon as Package,
} from "@phosphor-icons/react/ssr";
import { useQuery } from "convex/react";
import Link from "next/link";
import { use } from "react";
import { CatalogCard } from "@/components/storefront/catalog-card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { categoryName } from "@/lib/catalog";
import { api } from "../../../../../convex/_generated/api";

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
}

/** Published products in one category, from every open store. */
export default function CategoryPage({ params }: CategoryPageProps) {
  const { slug } = use(params);
  const catalog = useQuery(api.products.listCatalog, { category: slug });
  const name = categoryName(slug);
  const count = catalog?.counts[slug] ?? 0;

  return (
    <section className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-3">
        <Button asChild size="sm" variant="ghost">
          <Link href="/categories">
            <ArrowLeft aria-hidden className="size-4" />
            All categories
          </Link>
        </Button>
        <h1 className="text-title-1 text-balance">{name}</h1>
        <p className="text-body-sm text-muted-foreground tabular-nums">
          {catalog === undefined
            ? "Loading…"
            : `${count.toLocaleString()} ${count === 1 ? "product" : "products"}`}
        </p>
      </div>

      {catalog === undefined ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {["one", "two", "three"].map((key) => (
            <Skeleton className="aspect-[4/3]" key={key} />
          ))}
        </div>
      ) : null}

      {catalog?.products.length === 0 ? (
        <EmptyState
          action={
            <Button asChild variant="outline">
              <Link href="/categories">See other categories</Link>
            </Button>
          }
          description="Nobody has published anything here yet."
          icon={Package}
          title={`No ${name.toLowerCase()} yet`}
        />
      ) : null}

      {catalog && catalog.products.length > 0 ? (
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {catalog.products.map((product) => (
            <li key={product._id}>
              <CatalogCard product={product} />
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
