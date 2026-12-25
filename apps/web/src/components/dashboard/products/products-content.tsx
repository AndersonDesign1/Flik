"use client";

import {
  CaretRightIcon as Next,
  CaretLeftIcon as Previous,
} from "@phosphor-icons/react/ssr";
import { parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";
import type { DashboardProduct } from "@/components/dashboard/products/columns";
import { columns } from "@/components/dashboard/products/columns";
import type { DataTablePager } from "@/components/dashboard/products/data-table";
import { DataTable } from "@/components/dashboard/products/data-table";
import { ProductDetail } from "@/components/dashboard/products/product-detail";
import { ProductShelves } from "@/components/dashboard/products/product-shelves";
import { BandAside } from "@/components/shared/band-aside";
import { Button } from "@/components/ui/button";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";

const VIEWS = ["shelves", "list"] as const;
const VIEW_OPTIONS = [
  { label: "Shelves", value: "shelves" },
  { label: "List", value: "list" },
] satisfies { label: string; value: (typeof VIEWS)[number] }[];

interface ProductsContentProps {
  isLoading: boolean;
  pager: DataTablePager;
  products: DashboardProduct[];
}

function Shelves({ isLoading, pager, products }: ProductsContentProps) {
  if (isLoading) {
    return (
      <div aria-busy>
        <span className="sr-only" role="status">
          Loading your products…
        </span>
        <Skeleton className="h-96" />
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-6">
      <ProductShelves products={products} withFreeSpot={!pager.hasNext} />
      {pager.hasNext || pager.hasPrevious ? (
        <div className="flex justify-end gap-2">
          <Button
            aria-label="Previous products"
            disabled={!pager.hasPrevious}
            onClick={pager.onPrevious}
            size="icon"
            variant="outline"
          >
            <Previous aria-hidden />
          </Button>
          <Button
            aria-label="More products"
            disabled={!pager.hasNext}
            onClick={pager.onNext}
            size="icon"
            variant="outline"
          >
            <Next aria-hidden />
          </Button>
        </div>
      ) : null}
    </div>
  );
}

/** The seller's products on shelves, or as a table to search and sort. */
export function ProductsContent({
  isLoading,
  pager,
  products,
}: ProductsContentProps) {
  const [{ product: openId, view }, setState] = useQueryStates(
    {
      product: parseAsString,
      view: parseAsStringLiteral(VIEWS).withDefault("shelves"),
    },
    { history: "replace" }
  );
  const open = products.find((product) => product.id === openId);

  return (
    <>
      <BandAside>
        <SegmentedControl
          label="Show products as"
          onChange={(next) => setState({ view: next })}
          options={VIEW_OPTIONS}
          value={view}
        />
      </BandAside>
      {view === "shelves" ? (
        <Shelves isLoading={isLoading} pager={pager} products={products} />
      ) : (
        <DataTable
          columns={columns}
          data={products}
          emptyLabel="No products yet. Add one to start selling."
          isLoading={isLoading}
          onRowClick={(row) => setState({ product: row.id })}
          pager={pager}
          selectedId={open?.id}
        />
      )}
      <Sheet
        onOpenChange={(next) => !next && setState({ product: null })}
        open={open !== undefined}
      >
        <SheetContent
          className="w-full overflow-y-auto sm:max-w-lg"
          srTitle="Product details"
        >
          {open ? <ProductDetail product={open} /> : null}
        </SheetContent>
      </Sheet>
    </>
  );
}
