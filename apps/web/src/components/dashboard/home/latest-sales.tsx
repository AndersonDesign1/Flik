"use client";

import Link from "next/link";
import { ProductBox } from "@/components/storefront/product-box";
import { useNow } from "@/hooks/use-now";
import { useProductLooks } from "@/hooks/use-product-looks";
import type { Sale } from "@/lib/seller-stats";
import { formatMoney } from "@/lib/seller-stats";
import { timeAgo } from "@/lib/time-ago";

const SHOWN = 5;

/** The last few sales. Each opens its order. */
export function LatestSales({ sales }: { sales: Sale[] }) {
  const now = useNow();
  const looks = useProductLooks();
  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-title-2">Latest sales</h2>
        <Link
          className="text-body-sm text-link underline-offset-4 hover:underline"
          href="/sell/analytics#sales"
        >
          All sales
        </Link>
      </div>
      {sales.length > 0 ? (
        <ul className="flex flex-col">
          {sales.slice(0, SHOWN).map((sale) => {
            const [item] = sale.items;
            const look = looks.get(item?.productId ?? "");
            return (
              <li
                className="border-border border-b last:border-0"
                key={sale.orderId}
              >
                <Link
                  className="focus-visible:ring-ring flex items-center gap-4 rounded-lg py-3 outline-none focus-visible:ring-2"
                  href={`/sell/analytics?order=${sale.orderId}`}
                >
                  <div className="w-11 shrink-0">
                    <ProductBox
                      category={look?.category}
                      coverUrl={look?.coverUrl}
                      name={item?.name ?? "An order"}
                    />
                  </div>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="text-body-sm truncate font-medium">
                      {item?.name ?? "An order"}
                    </span>
                    <span className="text-caption text-muted-foreground truncate">
                      {sale.buyerName}, {timeAgo(sale.paidAt, now)}
                    </span>
                  </span>
                  <span className="text-body-sm font-medium tabular-nums">
                    {formatMoney(sale.amountMinor, sale.currency)}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-body-sm text-muted-foreground text-pretty">
          Your first sale lands here, and a bell rings for it.
        </p>
      )}
    </section>
  );
}
