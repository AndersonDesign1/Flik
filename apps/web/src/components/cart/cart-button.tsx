"use client";

import { ShoppingCartIcon as ShoppingCart } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useCart } from "@/contexts/cart-context";

export function CartButton() {
  const { totalItems } = useCart();

  return (
    <Button
      asChild
      className="relative size-11 md:size-9"
      size="icon"
      variant="ghost"
    >
      <Link
        aria-label={totalItems > 0 ? `Cart, ${totalItems} in it` : "Cart"}
        href="/cart"
      >
        <ShoppingCart />
        {totalItems > 0 && (
          <span className="bg-primary text-primary-foreground text-caption absolute inset-e-0 top-0 flex size-5 items-center justify-center rounded-full tabular-nums">
            {totalItems > 9 ? "9+" : String(totalItems)}
          </span>
        )}
      </Link>
    </Button>
  );
}
