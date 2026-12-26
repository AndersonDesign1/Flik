"use client";

import { MagnifyingGlassIcon as MagnifyingGlass } from "@phosphor-icons/react/ssr";
import { useQueries } from "convex/react";
import Link from "next/link";
import { parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";
import { useMemo, useRef, useState } from "react";
import scene from "@/components/landing/scene.module.css";
import { Stops } from "@/components/landing/stops";
import { CurrencySwitch } from "@/components/storefront/price";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CATALOG_CATEGORIES, categoryName } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import { api } from "../../../convex/_generated/api";
import { Bin } from "./bin";
import styles from "./browse.module.css";
import { Shelves, ShelvesSkeleton } from "./shelves";

const searchParsers = {
  category: parseAsStringLiteral(CATALOG_CATEGORIES.map(({ slug }) => slug)),
  q: parseAsString.withDefault(""),
};

type Catalog = typeof api.products.listCatalog._returnType;

/**
 * What the URL asks for: undefined while it loads, null if it failed. Asked for
 * this way, a failed search doesn't take the search field down with it.
 */
function useCatalog(category: string | null, query: string) {
  const { catalog } = useQueries(
    useMemo(
      () => ({
        catalog: {
          args: {
            ...(category ? { category } : {}),
            ...(query ? { search: query } : {}),
          },
          query: api.products.listCatalog,
        },
      }),
      [category, query]
    )
  );
  return catalog instanceof Error ? null : (catalog as Catalog | undefined);
}

function SearchForm({
  onSearch,
  query,
}: {
  onSearch: (query: string) => void;
  query: string;
}) {
  // The field follows the URL when it changes, as on back and forward.
  const [draft, setDraft] = useState(query);
  const [from, setFrom] = useState(query);
  if (from !== query) {
    setFrom(query);
    setDraft(query);
  }
  return (
    // biome-ignore lint/a11y/useSemanticElements: a form with the search role submits on Enter in every browser we support.
    <form
      className={cn(styles.search, "flex w-full gap-2")}
      onSubmit={(event) => {
        event.preventDefault();
        onSearch(draft.trim());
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
          placeholder="Search by product or store…"
          type="search"
          value={draft}
        />
      </div>
      <Button className="h-11 sm:h-10" type="submit">
        Search
      </Button>
    </form>
  );
}

/** Published products from open stores, narrowed by what's in the URL. */
export function Browse() {
  // Each search is a history entry, so the back button undoes it.
  const [{ category, q }, setSearch] = useQueryStates(searchParsers, {
    history: "push",
  });
  const query = q.trim();
  const catalog = useCatalog(category, query);
  const track = useRef<HTMLElement>(null);

  const search = (next: { category?: typeof category; q?: string | null }) => {
    setSearch(next).catch(() => undefined);
  };
  const form = (
    <SearchForm
      onSearch={(value) => search({ q: value || null })}
      query={query}
    />
  );
  const isLooking = query !== "" || category !== null;

  return (
    <>
      {isLooking ? (
        <section className="bg-tint-sun text-tint-foreground -mt-16 flex flex-col gap-6 px-4 pt-28 pb-8 lg:px-[max(24px,calc((100vw-1280px)/2))]">
          <h1 className="font-display text-display-lg lg:text-display-2xl text-balance break-words">
            {query ? `“${query}”` : categoryName(category ?? "")}
          </h1>
          {form}
        </section>
      ) : (
        <section
          className={cn(
            styles.track,
            "bg-tint-sun text-tint-foreground -mt-16"
          )}
          ref={track}
        >
          <Stops steps={1} />
          <div className={styles.stage} data-screen>
            <div className={styles.words}>
              <h1 className={cn(scene.giant, styles.title, "font-display")}>
                <span>Flick</span>
                <span>through</span>
              </h1>
              {form}
            </div>
            <div className={styles.bin}>
              <Bin products={catalog?.products ?? []} track={track} />
            </div>
          </div>
        </section>
      )}
      <section
        aria-label="Products"
        className="bg-background relative min-h-svh pt-24 pb-16"
        data-screen
        id="products"
      >
        <div className="flex flex-col gap-4 px-4 lg:px-[max(24px,calc((100vw-1280px)/2))]">
          <nav aria-label="Departments">
            <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-wrap lg:px-0">
              <li>
                <Button
                  aria-pressed={category === null}
                  onClick={() => search({ category: null })}
                  variant={category === null ? "default" : "quiet"}
                >
                  Everything
                </Button>
              </li>
              {CATALOG_CATEGORIES.map(({ name, slug }) => (
                <li key={slug}>
                  <Button
                    aria-pressed={category === slug}
                    onClick={() => search({ category: slug })}
                    variant={category === slug ? "default" : "quiet"}
                  >
                    {name}
                  </Button>
                </li>
              ))}
            </ul>
          </nav>
          <Found
            catalog={catalog}
            category={category}
            onClear={() => search({ category: null, q: null })}
            query={query}
          />
          <CurrencySwitch
            className="self-start"
            products={catalog?.products ?? []}
          />
        </div>
        {catalog === undefined ? <ShelvesSkeleton /> : null}
        {catalog && catalog.products.length > 0 ? (
          <Shelves free={!isLooking} products={catalog.products} />
        ) : null}
      </section>
    </>
  );
}

/** How many there are, or what to do when there are none. */
function Found({
  catalog,
  category,
  onClear,
  query,
}: {
  catalog: Catalog | null | undefined;
  category: string | null;
  onClear: () => void;
  query: string;
}) {
  if (catalog === undefined) {
    return null;
  }
  if (catalog === null) {
    return (
      <output className="flex flex-col items-start gap-5 py-12">
        <span className="font-display text-display-lg text-balance">
          We couldn’t look that up
        </span>
        <span className="text-body-lg text-muted-foreground text-pretty">
          Try again in a moment, or look at everything.
        </span>
        <Button onClick={onClear} size="lg">
          Show everything
        </Button>
      </output>
    );
  }
  const count = catalog.products.length;
  const where = category ? ` in ${categoryName(category)}` : "";
  const what = query ? ` for “${query}”` : "";
  if (count > 0) {
    return (
      <output className="text-body-sm text-muted-foreground block break-words tabular-nums">
        {count.toLocaleString()} {count === 1 ? "product" : "products"}
        {what}
        {where}
      </output>
    );
  }
  const isBare = Object.keys(catalog.counts).length === 0;
  return (
    <output className="flex flex-col items-start gap-5 py-12">
      <span className="font-display text-display-lg text-balance break-words">
        {isBare ? "The shelves are empty" : `Nothing${what}${where}`}
      </span>
      <span className="text-body-lg text-muted-foreground text-pretty">
        {isBare
          ? "Nobody has published anything yet. Yours could be first."
          : "Try another word, or look at everything."}
      </span>
      {isBare ? (
        <Button asChild size="lg">
          <Link href="/signup">Start selling</Link>
        </Button>
      ) : (
        <Button onClick={onClear} size="lg">
          Show everything
        </Button>
      )}
    </output>
  );
}
