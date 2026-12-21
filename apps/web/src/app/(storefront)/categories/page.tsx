"use client";

import { ArrowRightIcon as ArrowRight } from "@phosphor-icons/react/ssr";
import { useQuery } from "convex/react";
import Link from "next/link";
import { ProductKindTile } from "@/components/shared/product-kind-tile";
import { Card } from "@/components/ui/card";
import { CATALOG_CATEGORIES } from "@/lib/catalog";
import { api } from "../../../../convex/_generated/api";

/** Every category, with how many published products each has. */
export default function CategoriesPage() {
  const catalog = useQuery(api.products.listCatalog, {});

  return (
    <section className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-16 sm:px-6 lg:px-8">
      <div className="flex max-w-xl flex-col gap-3">
        <p className="text-overline text-muted-foreground font-mono tracking-[0.08em] uppercase">
          Explore Flik
        </p>
        <h1 className="text-title-1 text-balance">Browse by category</h1>
        <p className="text-body text-muted-foreground text-pretty">
          Digital products from independent creators, ready to download.
        </p>
      </div>

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {CATALOG_CATEGORIES.map((category) => {
          const count = catalog?.counts[category.slug];
          return (
            <li key={category.slug}>
              <Link
                className="group focus-visible:ring-ring block h-full rounded-xl outline-none focus-visible:ring-2"
                href={`/categories/${category.slug}`}
              >
                <Card className="flex h-full flex-col gap-4">
                  <ProductKindTile category={category.slug} size="md" />
                  <div className="flex flex-1 flex-col gap-1">
                    <h2 className="text-title-3">{category.name}</h2>
                    <p className="text-body-sm text-muted-foreground text-pretty">
                      {category.description}
                    </p>
                  </div>
                  <p className="text-body-sm text-muted-foreground flex items-center justify-between tabular-nums">
                    {count === undefined
                      ? "…"
                      : `${count.toLocaleString()} ${count === 1 ? "product" : "products"}`}
                    <ArrowRight
                      aria-hidden
                      className="size-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
                    />
                  </p>
                </Card>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
