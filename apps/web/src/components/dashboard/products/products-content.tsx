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
    <div className="flex h-full flex-1 flex-col gap-6">
      {/* Content */}
      <div className="flex-1">
        <DataTable
          actions={
            <Button asChild size="sm">
              <Link href="/dashboard/products/new">
                <AnimatedIcon
                  aria-hidden
                  className="size-4"
                  icon={Plus}
                  movement="turn"
                />
                Add product
              </Link>
            </Button>
          }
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
