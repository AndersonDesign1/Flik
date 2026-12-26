"use client";

import { XIcon as X } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import {
  BagLine,
  BagPage,
  BagTitle,
  BagTotal,
  EmptyBag,
} from "@/components/bag/bag-page";
import { BagCurrency, useBagPrice } from "@/components/bag/bag-price";
import { Button } from "@/components/ui/button";
import { useCart } from "@/contexts/cart-context";

export default function CartPage() {
  const { clearCart, isLoaded, items, removeItem } = useCart();
  const bag = useBagPrice(items);

  // The cart is saved in the browser, so there's nothing to show before it.
  if (!isLoaded) {
    return <div className="bg-tint-sand -mt-16 min-h-svh" />;
  }

  if (items.length === 0) {
    return (
      <EmptyBag>
        <Button asChild className="self-start" size="lg">
          <Link href="/search">Browse products</Link>
        </Button>
      </EmptyBag>
    );
  }

  return (
    <BagPage ground="bg-tint-sand" items={items}>
      <BagTitle>
        {items.length === 1 ? "One thing" : `${items.length} things`} in your
        bag
      </BagTitle>
      <ul>
        {items.map((item) => (
          <BagLine
            action={
              <Button
                aria-label={`Take out ${item.name}`}
                className="size-11"
                onClick={() => removeItem(item.id)}
                size="icon"
                variant="ghost"
              >
                <X />
              </Button>
            }
            item={item}
            key={item.id}
            price={bag.priceOf(item)}
            seller={item.seller}
          />
        ))}
      </ul>
      <div className="flex flex-col gap-4">
        <BagTotal>{bag.total}</BagTotal>
        <BagCurrency inDollarsFor={bag.inDollarsFor} items={items} />
        <Button asChild size="lg">
          <Link href="/checkout">Check out</Link>
        </Button>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-caption text-muted-foreground text-pretty">
            Secure checkout by Bachs
          </p>
          <Button onClick={clearCart} size="sm" variant="ghost">
            Empty the bag
          </Button>
        </div>
      </div>
    </BagPage>
  );
}
