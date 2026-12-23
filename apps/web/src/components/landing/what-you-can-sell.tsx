import { SellShelf } from "@/components/landing/sell-shelf";

export function WhatYouCanSell() {
  return (
    <section
      aria-labelledby="sell-title"
      className="text-tint-foreground scroll-mt-16 overflow-x-clip"
      id="sell"
    >
      <SellShelf>
        <h2 className="text-body-lg font-medium text-balance" id="sell-title">
          What people put on their shelf
        </h2>
      </SellShelf>
    </section>
  );
}
