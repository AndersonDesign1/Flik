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

interface ProductBuyActionsProps {
  product: {
    id: string;
    image?: string | null;
    name: string;
    price: number;
    seller: string;
  };
}

/**
 * Add to cart, or a link to the library for buyers who already own it. The
 * seller can't buy their own product, so they get a note instead.
 */
export function ProductBuyActions({ product }: ProductBuyActionsProps) {
  const { addItem, isInCart } = useCart();
  const access = useQuery(api.payments.getMyProductAccess, {
    productId: product.id,
  });

  if (access === "owned") {
    return (
      <Button asChild className="h-12 gap-2 rounded-full" variant="outline">
        <Link href="/account/library">
          <Download aria-hidden className="size-4" />
          In your library
        </Link>
      </Button>
    );
  }

  if (access === "seller") {
    return (
      <p className="text-muted-foreground text-sm">
        This is your product, so it can't go in your cart.
      </p>
    );
  }

  if (isInCart(product.id)) {
    return (
      <Button
        asChild
        className="bg-accent-strong hover:bg-accent-strong/90 text-accent-foreground h-12 gap-2 rounded-full"
      >
        <Link href="/cart">
          <Check aria-hidden className="size-4" />
          In Cart - View Cart
        </Link>
      </Button>
    );
  }

  return (
    <Button
      className="h-12 gap-2 rounded-full"
      onClick={() =>
        addItem({
          id: product.id,
          name: product.name,
          price: product.price,
          seller: product.seller,
          image: product.image ?? undefined,
        })
      }
    >
      <ShoppingCart aria-hidden className="size-4" />
      Add to Cart
    </Button>
  );
}
