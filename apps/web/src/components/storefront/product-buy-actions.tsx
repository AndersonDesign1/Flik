"use client";

import {
  CheckIcon as Check,
  DownloadSimpleIcon as Download,
  ShoppingCartIcon as ShoppingCart,
} from "@phosphor-icons/react/ssr";
import { useQuery } from "convex/react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useCart } from "@/contexts/cart-context";
import { api } from "../../../convex/_generated/api";
import type { Prices } from "../../../convex/lib/prices";

interface ProductBuyActionsProps {
  product: {
    category?: string;
    id: string;
    image?: string | null;
    name: string;
    price: number;
    priceNgn?: number;
    prices?: Prices;
    seller: string;
  };
}

/**
 * Add to cart, or a link to the library for buyers who already own it. The
 * seller can’t buy their own product, so they get a note instead.
 */
export function ProductBuyActions({ product }: ProductBuyActionsProps) {
  const { addItem, isInCart } = useCart();
  const access = useQuery(api.payments.getMyProductAccess, {
    productId: product.id,
  });

  if (access === "owned") {
    return (
      <Button asChild size="lg" variant="outline">
        <Link href="/buy/library">
          <Download aria-hidden />
          In your library
        </Link>
      </Button>
    );
  }

  if (access === "seller") {
    return (
      <p className="text-body-sm text-muted-foreground text-pretty">
        This is your product, so it can’t go in your cart.
      </p>
    );
  }

  if (isInCart(product.id)) {
    return (
      <Button asChild size="lg" variant="secondary">
        <Link href="/cart">
          <Check aria-hidden />
          In your bag. See it
        </Link>
      </Button>
    );
  }

  return (
    <Button
      onClick={() =>
        addItem({
          category: product.category,
          id: product.id,
          name: product.name,
          price: product.price,
          priceNgn: product.priceNgn,
          prices: product.prices,
          seller: product.seller,
          image: product.image ?? undefined,
        })
      }
      size="lg"
      variant="brand"
    >
      <ShoppingCart aria-hidden />
      Add to bag
    </Button>
  );
}
