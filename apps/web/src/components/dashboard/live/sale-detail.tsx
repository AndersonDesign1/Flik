"use client";

import {
  CalendarBlankIcon as Calendar,
  EnvelopeSimpleIcon as Mail,
  PackageIcon as Package,
  ReceiptIcon as Receipt,
} from "@phosphor-icons/react/ssr";
import type { Sale } from "@/lib/seller-stats";
import { formatMoney, orderNumber } from "@/lib/seller-stats";

const dateTime = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
});

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 p-4">
      <span className="text-muted-foreground text-sm">{label}</span>
      <span className="text-foreground text-sm font-medium tabular-nums">
        {value}
      </span>
    </div>
  );
}

/** Everything about one paid order, for the side sheet. */
export function SaleDetail({ sale }: { sale: Sale }) {
  const earnings = sale.amountMinor - sale.platformFeeMinor;

  return (
    <div className="flex flex-col gap-6">
      <div className="border-border/40 flex flex-col gap-1 border-b pb-6">
        <h2 className="text-foreground text-lg font-semibold tracking-tight">
          Order {orderNumber(sale.orderId)}
        </h2>
        <p className="text-muted-foreground flex items-center gap-2 text-sm">
          <Calendar aria-hidden className="size-4" />
          Paid {dateTime.format(sale.paidAt)}
        </p>
      </div>

      <section className="flex flex-col gap-3">
        <h3 className="text-muted-foreground text-xs font-medium tracking-wider uppercase">
          Money
        </h3>
        <div className="divide-border/40 border-border/40 bg-card divide-y rounded-xl border">
          <Row
            label="Buyer paid"
            value={formatMoney(sale.amountMinor, sale.currency)}
          />
          <Row
            label="Flik fee"
            value={`−${formatMoney(sale.platformFeeMinor, sale.currency)}`}
          />
          <Row
            label="Your earnings"
            value={formatMoney(earnings, sale.currency)}
          />
        </div>
        <p className="text-muted-foreground text-xs">
          Bachs adds your earnings to your balance once the payment settles.
        </p>
      </section>

      <section className="flex flex-col gap-3">
        <h3 className="text-muted-foreground text-xs font-medium tracking-wider uppercase">
          Customer
        </h3>
        <div className="border-border/40 bg-card flex flex-col gap-1 rounded-xl border p-4">
          <span className="text-foreground font-medium">{sale.buyerName}</span>
          {sale.buyerEmail ? (
            <a
              className="text-muted-foreground hover:text-foreground inline-flex min-h-11 items-center gap-2 text-sm"
              href={`mailto:${sale.buyerEmail}`}
            >
              <Mail aria-hidden className="size-4" />
              {sale.buyerEmail}
            </a>
          ) : null}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h3 className="text-muted-foreground text-xs font-medium tracking-wider uppercase">
          {sale.items.length === 1 ? "Product" : "Products"}
        </h3>
        <ul className="divide-border/40 border-border/40 bg-card divide-y rounded-xl border">
          {sale.items.map((item) => (
            <li
              className="flex items-center justify-between gap-3 p-4"
              key={item.productId}
            >
              <span className="flex min-w-0 items-center gap-3">
                <Package
                  aria-hidden
                  className="text-muted-foreground size-4 shrink-0"
                />
                <span className="text-foreground truncate text-sm font-medium">
                  {item.name}
                </span>
              </span>
              <span className="text-sm tabular-nums">
                {formatMoney(Math.round(item.price * 100), sale.currency)}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <p className="text-muted-foreground flex items-center gap-2 text-xs">
        <Receipt aria-hidden className="size-4" />
        Paid through Bachs checkout.
      </p>
    </div>
  );
}
