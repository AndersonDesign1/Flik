"use client";

import { useQuery } from "convex/react";
import { useMemo } from "react";
import { useCart } from "@/contexts/cart-context";
import { priceCart } from "@/lib/cart-storage";
import { api } from "../../convex/_generated/api";

/**
 * The cart at today's prices, for the pages that show a total. The saved cart
 * keeps the price from the day each product was added.
 */
export function usePricedCart() {
  const { items } = useCart();
  const productIds = useMemo(() => items.map((item) => item.id), [items]);
  const current = useQuery(
    api.products.getCartPrices,
    productIds.length > 0 ? { productIds } : "skip"
  );
  const priced = useMemo(() => priceCart(items, current), [items, current]);
  return { ...priced, isPricing: items.length > 0 && current === undefined };
}
