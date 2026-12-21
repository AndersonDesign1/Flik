"use client";

import { useQuery } from "convex/react";
import { useMemo } from "react";
import { api } from "../../convex/_generated/api";

const LOOKUP_SIZE = 100;

/**
 * The seller's product categories by id, so sales and top-seller rows can
 * show each product's kind tile. Covers the newest 100 products; older
 * ones fall back to the plain download tile.
 */
export function useProductCategories() {
  const result = useQuery(api.products.listMyProducts, {
    paginationOpts: { numItems: LOOKUP_SIZE, cursor: null },
  });
  return useMemo(() => {
    const map = new Map<string, string | undefined>();
    for (const product of result?.page ?? []) {
      map.set(product._id, product.category);
    }
    return map;
  }, [result]);
}
