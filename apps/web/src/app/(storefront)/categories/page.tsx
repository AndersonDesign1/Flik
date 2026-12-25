"use client";

import { useQuery } from "convex/react";
import Link from "next/link";
import { DEPARTMENTS } from "@/components/browse/departments";
import styles from "@/components/browse/departments.module.css";
import { Prop } from "@/components/landing/prop";
import scene from "@/components/landing/scene.module.css";
import { CATALOG_CATEGORIES } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import { api } from "../../../../convex/_generated/api";

/** Every category as a department to walk into, with what's in it today. */
export default function CategoriesPage() {
  const catalog = useQuery(api.products.listCatalog, {});

  return (
    <section>
      <h1 className="sr-only">Browse by category</h1>
      <ul className={styles.wall}>
        {CATALOG_CATEGORIES.map(({ name, slug }) => {
          const { ground, prop } = DEPARTMENTS[slug];
          return (
            <li key={slug}>
              <Link
                className={cn(
                  styles.door,
                  ground,
                  "text-tint-foreground focus-visible:outline-ring gap-2 focus-visible:outline-2"
                )}
                href={`/categories/${slug}`}
              >
                <h2 className={cn(scene.giant, styles.name, "font-display")}>
                  {name}
                </h2>
                <p className="text-body-sm lg:text-body tabular-nums">
                  {/* A category with no live products has no key. */}
                  {catalog ? countLabel(catalog.counts[slug] ?? 0) : "…"}
                </p>
                <span aria-hidden className={styles.thing}>
                  <Prop
                    name={prop}
                    preload
                    sizes="(min-width: 1024px) 20vw, 40vw"
                  />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function countLabel(count: number): string {
  if (count === 0) {
    return "Nothing yet";
  }
  return `${count.toLocaleString()} ${count === 1 ? "product" : "products"}`;
}
