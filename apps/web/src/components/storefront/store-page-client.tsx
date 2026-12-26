"use client";

import { MagnifyingGlassIcon as MagnifyingGlass } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import type { inferParserType } from "nuqs";
import { useQueryStates } from "nuqs";
import { Shelves } from "@/components/browse/shelves";
import { CurrencySwitch, Price } from "@/components/storefront/price";
import { ProductBox } from "@/components/storefront/product-box";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SegmentedControl } from "@/components/ui/segmented-control";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { kindLabel } from "@/lib/product-kind";
import type {
  StoreSortOption,
  StoreViewOption,
} from "@/lib/store-search-params";
import {
  STORE_SORT_OPTIONS,
  storeSearchParamParsers,
} from "@/lib/store-search-params";
import { cn } from "@/lib/utils";
import type { Prices } from "../../../convex/lib/prices";
import styles from "./store-page.module.css";

interface StoreProductCard {
  _id: string;
  category: string;
  compareAtPrice?: number;
  coverUrl?: string;
  name: string;
  price: number;
  priceNgn?: number;
  prices?: Prices;
  sales: number;
  slug: string;
  tags: string[];
}

interface StorePageClientProps {
  availableCategories: string[];
  availableTags: string[];
  description?: string;
  ownerName: string;
  page: number;
  pageCount: number;
  productCount: number;
  products: StoreProductCard[];
  storeName: string;
  total: number;
  totalSales: number;
}

const SORTS: Record<StoreSortOption, string> = {
  best_selling: "Best selling",
  featured: "Featured",
  newest: "Newest",
  price_asc: "Lowest price",
  price_desc: "Highest price",
};

const VIEWS: { label: string; value: StoreViewOption }[] = [
  { label: "Shelves", value: "grid" },
  { label: "List", value: "list" },
];

/** Stands for "no filter", since a choice needs a value. */
const ALL = "all";

function Pick({
  label,
  onChange,
  options,
  value,
}: {
  label: string;
  onChange: (value: string) => void;
  options: { label: string; value: string }[];
  value: string;
}) {
  return (
    <Select onValueChange={onChange} value={value}>
      <SelectTrigger aria-label={label} className="w-40">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

type StoreState = inferParserType<typeof storeSearchParamParsers>;

/** Search, filters and order. They only show what this store has. */
function Tools({
  categories,
  change,
  count,
  products,
  state,
  tags,
  total,
}: {
  categories: string[];
  change: (next: Partial<StoreState>) => void;
  count: number;
  products: StoreProductCard[];
  state: StoreState;
  tags: string[];
  total: number;
}) {
  const isNarrowed = Boolean(state.search || state.category || state.tag);
  return (
    <div className={styles.tools}>
      <div>
        <Label className="sr-only" htmlFor="store-search">
          Search this store
        </Label>
        <Input
          icon={MagnifyingGlass}
          id="store-search"
          onChange={(event) => change({ page: 1, search: event.target.value })}
          placeholder="Search this store…"
          type="search"
          value={state.search}
        />
      </div>
      <div className={styles.picks}>
        {categories.length > 1 ? (
          <Pick
            label="Kind of product"
            onChange={(value) =>
              change({ category: value === ALL ? "" : value, page: 1 })
            }
            options={[
              { label: "Every kind", value: ALL },
              ...categories.map((value) => ({
                label: kindLabel(value),
                value,
              })),
            ]}
            value={state.category || ALL}
          />
        ) : null}
        {tags.length > 0 ? (
          <Pick
            label="Tag"
            onChange={(value) =>
              change({ page: 1, tag: value === ALL ? "" : value })
            }
            options={[
              { label: "Every tag", value: ALL },
              ...tags.map((value) => ({ label: value, value })),
            ]}
            value={state.tag || ALL}
          />
        ) : null}
        <Pick
          label="Order"
          onChange={(value) =>
            change({ page: 1, sort: value as StoreSortOption })
          }
          options={STORE_SORT_OPTIONS.map((value) => ({
            label: SORTS[value],
            value,
          }))}
          value={state.sort}
        />
        <SegmentedControl
          label="View"
          onChange={(view) => change({ view })}
          options={VIEWS}
          value={state.view}
        />
        <CurrencySwitch products={products} />
      </div>
      {isNarrowed && total > 0 ? (
        <output className="text-body-sm text-store-muted tabular-nums">
          {total.toLocaleString()} of {count.toLocaleString()}
        </output>
      ) : null}
    </div>
  );
}

function Empty({
  isBare,
  onClear,
  ownerName,
}: {
  /** Nothing is published yet, as opposed to nothing found. */
  isBare: boolean;
  onClear: () => void;
  ownerName: string;
}) {
  return (
    <div className="flex flex-col items-start gap-5 px-4 py-20 lg:px-[max(24px,calc((100vw-1280px)/2))]">
      <h2 className="font-store-display text-display-md text-balance">
        {isBare ? "The shelves are still empty" : "Nothing here matches that"}
      </h2>
      {isBare ? (
        <p className="text-body-lg text-store-muted text-pretty">
          {ownerName} hasn’t put anything out yet. Come back soon.
        </p>
      ) : (
        <Button onClick={onClear} size="lg" variant="store">
          Show everything
        </Button>
      )}
    </div>
  );
}

function Pages({
  count,
  onPick,
  page,
}: {
  count: number;
  onPick: (page: number) => void;
  page: number;
}) {
  return (
    <nav
      aria-label="Pages"
      className="flex items-center justify-between gap-3 px-4 py-8 lg:px-[max(24px,calc((100vw-1280px)/2))]"
    >
      <Button
        disabled={page <= 1}
        onClick={() => onPick(page - 1)}
        variant="store-quiet"
      >
        Previous
      </Button>
      <p className="text-body-sm text-store-muted tabular-nums">
        {page} of {count}
      </p>
      <Button
        disabled={page >= count}
        onClick={() => onPick(page + 1)}
        variant="store"
      >
        Next
      </Button>
    </nav>
  );
}

/** A creator's store: their name on the wall and their work on the shelves. */
export function StorePageClient({
  availableCategories,
  availableTags,
  description,
  ownerName,
  page,
  pageCount,
  productCount,
  products,
  storeName,
  total,
  totalSales,
}: StorePageClientProps) {
  // The server has read the same URL, so both start out alike.
  const [state, setState] = useQueryStates(storeSearchParamParsers, {
    history: "replace",
    shallow: false,
  });
  const change = (next: Partial<StoreState>) => {
    setState(next).catch(() => undefined);
  };
  const facts = [
    `By ${ownerName}`,
    `${productCount.toLocaleString()} ${productCount === 1 ? "product" : "products"}`,
    totalSales > 0 ? `${totalSales.toLocaleString()} sold` : "",
  ].filter(Boolean);

  return (
    <div className="bg-store-bg text-store-fg min-h-svh">
      <header
        className={cn(
          styles.head,
          "bg-store-accent text-store-accent-foreground"
        )}
      >
        <h1
          className={cn(styles.name, "font-store-display")}
          style={
            {
              "--letters": Math.max(8, storeName.length),
            } as React.CSSProperties
          }
        >
          {storeName}
        </h1>
        {description?.trim() ? (
          <p className="text-body-lg max-w-prose text-pretty break-words">
            {description.trim()}
          </p>
        ) : null}
        <p className="text-body-sm tabular-nums">{facts.join(", ")}</p>
      </header>

      {productCount > 0 ? (
        <Tools
          categories={availableCategories}
          change={change}
          count={productCount}
          products={products}
          state={state}
          tags={availableTags}
          total={total}
        />
      ) : null}
      {products.length === 0 ? (
        <Empty
          isBare={productCount === 0}
          onClear={() => change({ category: "", page: 1, search: "", tag: "" })}
          ownerName={ownerName}
        />
      ) : null}
      {products.length > 0 && state.view === "grid" ? (
        <Shelves
          products={products.map((product) => ({
            ...product,
            storeName: undefined,
          }))}
          rail={{
            ink: "var(--store-accent-soft-foreground)",
            paint: "var(--store-accent-soft)",
          }}
        />
      ) : null}
      {products.length > 0 && state.view === "list" ? (
        <ul className={cn(styles.rows, "pt-6")}>
          {products.map((product) => (
            <li className="border-store-border border-t" key={product._id}>
              <Link href={`/products/${product.slug}`}>
                <ProductBox
                  category={product.category}
                  coverUrl={product.coverUrl}
                  name={product.name}
                />
                <span className="font-store-display text-title-1 lg:text-display-md min-w-0 break-words">
                  {product.name}
                </span>
                <span className="text-body">
                  <Price
                    compareAtPrice={product.compareAtPrice}
                    price={product.price}
                    priceNgn={product.priceNgn}
                    prices={product.prices}
                  />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}

      {pageCount > 1 ? (
        <Pages
          count={pageCount}
          onPick={(next) => change({ page: next })}
          page={page}
        />
      ) : null}
    </div>
  );
}
