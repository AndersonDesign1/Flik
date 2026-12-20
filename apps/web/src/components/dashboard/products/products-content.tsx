"use client";

import { PlusIcon as Plus } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { useState } from "react";
import type { DashboardProduct } from "@/components/dashboard/products/columns";
import { columns } from "@/components/dashboard/products/columns";
import { DataTable } from "@/components/dashboard/products/data-table";
import { ProductDetail } from "@/components/dashboard/products/product-detail";
import { AnimatedIcon } from "@/components/ui/animated-icon";
import { Button } from "@/components/ui/button";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { Sheet, SheetContent } from "@/components/ui/sheet";

interface ProductsContentProps {
  pagination?: {
    hasPrevious: boolean;
    hasNext: boolean;
    onPrevious: () => void;
    onNext: () => void;
    isLoading?: boolean;
  };
  products: DashboardProduct[];
}

export function ProductsContent({
  products,
  pagination,
}: ProductsContentProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selectedProduct = products.find((p) => p.id === selectedId);

  return (
    <div className="flex h-full flex-1 flex-col space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-foreground text-lg font-semibold">Products</h2>
          <p className="text-muted-foreground hidden text-sm sm:block">
            Manage your product catalog.
          </p>
        </div>
        <Button asChild className="h-9 gap-2" size="sm">
          <Link
            className="inline-flex items-center gap-2"
            href="/dashboard/products/new"
          >
            <AnimatedIcon className="h-4 w-4" icon={Plus} movement="turn" />
            <span className="hidden sm:inline">Add product</span>
            <span className="sm:hidden">Add</span>
          </Link>
        </Button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden pt-1 pl-1">
        <DataTable
          columns={columns}
          data={products}
          onRowClick={(row) => setSelectedId(row.id)}
          selectedId={selectedId || undefined}
        />
      </div>

      {pagination ? (
        <Pagination className="justify-end">
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious
                aria-disabled={!pagination.hasPrevious || pagination.isLoading}
                className={
                  pagination.hasPrevious
                    ? undefined
                    : "pointer-events-none opacity-50"
                }
                href="#"
                onClick={(event) => {
                  event.preventDefault();
                  if (!pagination.hasPrevious || pagination.isLoading) {
                    return;
                  }
                  pagination.onPrevious();
                }}
              />
            </PaginationItem>
            <PaginationItem>
              <PaginationNext
                aria-disabled={!pagination.hasNext || pagination.isLoading}
                className={
                  pagination.hasNext
                    ? undefined
                    : "pointer-events-none opacity-50"
                }
                href="#"
                onClick={(event) => {
                  event.preventDefault();
                  if (!pagination.hasNext || pagination.isLoading) {
                    return;
                  }
                  pagination.onNext();
                }}
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      ) : null}

      <Sheet
        onOpenChange={(open) => !open && setSelectedId(null)}
        open={!!selectedId}
      >
        <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
          {selectedProduct && <ProductDetail product={selectedProduct} />}
        </SheetContent>
      </Sheet>
    </div>
  );
}
