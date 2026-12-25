"use client";

import { useQuery } from "convex/react";
import { useMemo } from "react";
import { api } from "../../convex/_generated/api";

const LOOKUP_SIZE = 100;

export interface ProductLook {
  category: string;
  coverUrl?: string;
}

/**
 * What the seller's products look like on a shelf, by id. Covers the newest
 * 100; older ones fall back to a plain box with their name on it.
 */
export function useProductLooks() {
  const result = useQuery(api.products.listMyProducts, {
    paginationOpts: { cursor: null, numItems: LOOKUP_SIZE },
  });
  return useMemo(
    () =>
      new Map<string, ProductLook>(
        (result?.page ?? []).map((product) => [
          product._id,
          { category: product.category, coverUrl: product.coverUrl },
        ])
      ),
    [result]
  );
}
