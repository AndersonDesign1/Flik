"use client";

import {
  MagnifyingGlassIcon as MagnifyingGlass,
  PackageIcon as Package,
} from "@phosphor-icons/react/ssr";
import { useQuery } from "convex/react";
import Link from "next/link";
import { parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";
import { Suspense, useRef, useState } from "react";
import { CatalogCard } from "@/components/storefront/catalog-card";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { CATALOG_CATEGORIES, categoryName } from "@/lib/catalog";
import { api } from "../../../../convex/_generated/api";

// The select needs a value for "no filter"; the URL just leaves it out.
const ALL = "all";

const searchParsers = {
  category: parseAsStringLiteral(CATALOG_CATEGORIES.map(({ slug }) => slug)),
  q: parseAsString.withDefault(""),
};

/** Published products from open stores, narrowed by what's in the URL. */
export default function SearchPage() {
  return (
    <section className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex max-w-xl flex-col gap-3">
        <h1 className="text-title-1 text-balance">Search products</h1>
        <p className="text-body text-muted-foreground text-pretty">
          Digital products from independent creators, ready to download.
        </p>
      </div>
      {/* The URL is only known in the browser. */}
      <Suspense fallback={<ResultsSkeleton />}>
        <Search />
      </Suspense>
    </section>
  );
}

function Search() {
  // Each search is a history entry, so the back button undoes it.
  const [{ category, q }, setSearch] = useQueryStates(searchParsers, {
    history: "push",
  });
  const catalog = useQuery(api.products.listCatalog, {
    category: category ?? undefined,
    search: q.trim() || undefined,
  });

  // The field follows the URL when it changes, as on back and forward.
  const [draft, setDraft] = useState(q);
  const [urlQuery, setUrlQuery] = useState(q);
  if (urlQuery !== q) {
    setUrlQuery(q);
    setDraft(q);
  }
  const field = useRef<HTMLInputElement>(null);

  const clear = () => {
    setDraft("");
    setSearch({ category: null, q: null }).catch(() => undefined);
    field.current?.focus();
  };

  return (
    <>
      {/* biome-ignore lint/a11y/useSemanticElements: a form with the search role submits on Enter in every browser we support. */}
      <form
        className="flex flex-col gap-3 sm:flex-row"
        onSubmit={(event) => {
          event.preventDefault();
          setSearch({ q: draft.trim() || null }).catch(() => undefined);
        }}
        role="search"
      >
        <div className="flex-1">
          <Label className="sr-only" htmlFor="search-field">
            Search products
          </Label>
          <Input
            enterKeyHint="search"
            icon={MagnifyingGlass}
            id="search-field"
            maxLength={100}
            name="q"
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Search by product or store"
            ref={field}
            type="search"
            value={draft}
          />
        </div>
        <Select
          onValueChange={(value) => {
            const next = CATALOG_CATEGORIES.find(({ slug }) => slug === value);
            setSearch({ category: next?.slug ?? null }).catch(() => undefined);
          }}
          value={category ?? ALL}
        >
          <SelectTrigger
            aria-label="Category"
            className="w-full sm:w-48"
            size="lg"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All categories</SelectItem>
            {CATALOG_CATEGORIES.map(({ name, slug }) => (
              <SelectItem key={slug} value={slug}>
                {name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button className="h-11 sm:h-10" type="submit">
          Search
        </Button>
      </form>

      <Results
        catalog={catalog}
        category={category}
        onClear={clear}
        query={q.trim()}
      />
    </>
  );
}

function Results({
  catalog,
  category,
  onClear,
  query,
}: {
  catalog: typeof api.products.listCatalog._returnType | undefined;
  category: string | null;
  onClear: () => void;
  query: string;
}) {
  if (catalog === undefined) {
    return <ResultsSkeleton />;
  }

  if (Object.keys(catalog.counts).length === 0) {
    return (
      <EmptyState
        action={
          <Button asChild variant="outline">
            <Link href="/sell">Start selling</Link>
          </Button>
        }
        description="Nobody has published anything yet."
        icon={Package}
        title="No products yet"
      />
    );
  }

  const inCategory = category ? ` in ${categoryName(category)}` : "";
  const forQuery = query ? ` for “${query}”` : "";
  const count = catalog.products.length;

  return (
    <div className="flex flex-col gap-4">
      <output className="text-body-sm text-muted-foreground block break-words tabular-nums">
        {count.toLocaleString()} {count === 1 ? "product" : "products"}
        {forQuery}
        {inCategory}
      </output>
      {count === 0 ? (
        <EmptyState
          action={
            <Button onClick={onClear} variant="outline">
              Clear search
            </Button>
          }
          className="break-words"
          description="Try another word or look across every category."
          icon={MagnifyingGlass}
          title={`Nothing found${forQuery}${inCategory}`}
        />
      ) : (
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {catalog.products.map((product) => (
            <li key={product._id}>
              <CatalogCard product={product} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** The result count and card grid with the data taken out. */
function ResultsSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-4">
      <span className="sr-only">Loading products</span>
      <Skeleton className="h-5 w-24" />
      <ul aria-hidden className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {["one", "two", "three"].map((key) => (
          <li key={key}>
            <Card padding="none">
              <Skeleton className="aspect-[4/3]" />
              <div className="flex flex-col gap-2 p-4">
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="mt-2 h-4 w-14" />
              </div>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}
