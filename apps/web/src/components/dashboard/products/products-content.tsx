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
              <Link href="/sell/products/new">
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
          emptyLabel="No products yet. Add one to start selling."
          isLoading={pagination?.isLoading}
          onRowClick={(row) => setSelectedId(row.id)}
          pager={pagination}
          selectedId={selectedId || undefined}
        />
      </div>

      <Sheet
        onOpenChange={(open) => !open && setSelectedId(null)}
        open={!!selectedId}
      >
        <SheetContent
          className="w-full overflow-y-auto sm:max-w-lg"
          srTitle="Product details"
        >
          {selectedProduct && <ProductDetail product={selectedProduct} />}
        </SheetContent>
      </Sheet>
    </div>
  );
}
