"use client";

import { useQuery } from "convex/react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { use } from "react";
import { DEPARTMENTS } from "@/components/browse/departments";
import styles from "@/components/browse/departments.module.css";
import { Shelves, ShelvesSkeleton } from "@/components/browse/shelves";
import { Prop } from "@/components/landing/prop";
import scene from "@/components/landing/scene.module.css";
import { CurrencySwitch } from "@/components/storefront/price";
import { KIND_PAINT } from "@/components/storefront/product-box";
import { Button } from "@/components/ui/button";
import { CATALOG_CATEGORIES } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import { api } from "../../../../../convex/_generated/api";

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
}

/** Published products in one category, from every open store. */
export default function CategoryPage({ params }: CategoryPageProps) {
  const { slug } = use(params);
  const catalog = useQuery(api.products.listCatalog, { category: slug });
  const category = CATALOG_CATEGORIES.find((item) => item.slug === slug);
  if (!category) {
    notFound();
  }
  const { ground, prop } = DEPARTMENTS[category.slug];
  const rail = { paint: KIND_PAINT[category.slug] };

  return (
    <>
      <section
        className={cn(styles.band, ground, "text-tint-foreground -mt-16")}
      >
        <h1 className={cn(scene.giant, styles.title, "font-display")}>
          {category.name}
        </h1>
        <p className="text-body-lg text-pretty">{category.description}</p>
        <span aria-hidden className={styles.thing}>
          <Prop name={prop} preload sizes="(min-width: 1024px) 30vw, 60vw" />
        </span>
      </section>
      <section aria-label="Products" className="bg-background relative">
        <div className="flex px-4 pt-6 empty:hidden lg:px-[max(24px,calc((100vw-1280px)/2))]">
          <CurrencySwitch products={catalog?.products ?? []} />
        </div>
        {catalog === undefined ? <ShelvesSkeleton rail={rail} /> : null}
        {catalog && catalog.products.length > 0 ? (
          <Shelves free products={catalog.products} rail={rail} />
        ) : null}
        <div className="flex flex-col items-start gap-5 px-4 py-14 lg:px-[max(24px,calc((100vw-1280px)/2))]">
          {catalog?.products.length === 0 ? (
            <>
              <h2 className="font-display text-display-md text-balance">
                This shelf is still empty
              </h2>
              <Button asChild size="lg">
                <Link href="/signup">Start selling</Link>
              </Button>
            </>
          ) : null}
          <Button asChild variant="outline">
            <Link href="/categories#departments">See every category</Link>
          </Button>
        </div>
      </section>
    </>
  );
}
