import { SellShelf } from "@/components/landing/sell-shelf";

export function WhatYouCanSell() {
  return (
    <section
      aria-labelledby="sell-title"
      className="text-tint-foreground"
      data-screen
      id="sell"
    >
      <SellShelf>
        <h2
          className="text-title-2 lg:text-title-1 text-balance"
          id="sell-title"
        >
          What people put on their shelf
        </h2>
      </SellShelf>
    </section>
  );
}
