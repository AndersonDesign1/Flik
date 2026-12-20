"use client";

import { ShoppingCartIcon as ShoppingCart } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useCart } from "@/contexts/cart-context";

export function CartButton() {
  const { totalItems } = useCart();

  return (
    <Button asChild className="relative" size="icon" variant="ghost">
      <Link href="/cart">
        <ShoppingCart className="h-5 w-5" />
        {totalItems > 0 && (
          <span className="bg-primary text-primary-foreground absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full text-xs font-medium">
            {totalItems > 9 ? "9+" : String(totalItems)}
          </span>
        )}
      </Link>
    </Button>
  );
}
