"use client";

import { EnvelopeSimpleIcon as Mail } from "@phosphor-icons/react/ssr";
import { ProductKindTile } from "@/components/shared/product-kind-tile";
import { Card } from "@/components/ui/card";
import { useProductCategories } from "@/hooks/use-product-categories";
import type { Sale } from "@/lib/seller-stats";
import { formatMoney, orderNumber } from "@/lib/seller-stats";

const dateTime = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
});

const OVERLINE =
  "text-overline text-muted-foreground font-mono tracking-[0.08em] uppercase";

/** A titled block of the panel, headed like the dashboard's table heads. */
export function PanelSection({
  children,
  title,
}: {
  children: React.ReactNode;
  title: string;
}) {
  return (
    <section className="flex flex-col gap-3">
      <h3 className={OVERLINE}>{title}</h3>
      {children}
    </section>
  );
}

/** Everything about one paid order, for the side panel. */
export function SaleDetail({ sale }: { sale: Sale }) {
  const categories = useProductCategories();
  const earnings = sale.amountMinor - sale.platformFeeMinor;
  const money = [
    {
      label: "Buyer paid",
      value: formatMoney(sale.amountMinor, sale.currency),
    },
    {
      label: "Flik fee",
      value: `−${formatMoney(sale.platformFeeMinor, sale.currency)}`,
    },
    { label: "Your earnings", value: formatMoney(earnings, sale.currency) },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h2 className="text-title-2">Order {orderNumber(sale.orderId)}</h2>
        <p className="text-body-sm text-muted-foreground text-pretty">
          Paid {dateTime.format(sale.paidAt)} through Bachs checkout
        </p>
      </div>

      <PanelSection title="Money">
        <Card padding="none">
          <dl className="divide-border divide-y">
            {money.map((row) => (
              <div
                className="flex items-center justify-between gap-4 px-4 py-3"
                key={row.label}
              >
                <dt className="text-body-sm text-muted-foreground">
                  {row.label}
                </dt>
                <dd className="text-body-sm font-medium tabular-nums">
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>
        </Card>
        <p className="text-caption text-muted-foreground text-pretty">
          Bachs adds your earnings to your balance once the payment settles.
        </p>
      </PanelSection>

      <PanelSection title="Customer">
        <Card className="flex flex-col gap-1">
          <span className="text-body-sm font-medium">{sale.buyerName}</span>
          {sale.buyerEmail ? (
            <a
              className="text-body-sm text-muted-foreground hover:text-foreground inline-flex min-h-11 items-center gap-2 sm:min-h-8"
              href={`mailto:${sale.buyerEmail}`}
            >
              <Mail aria-hidden className="size-4 shrink-0" />
              {sale.buyerEmail}
            </a>
          ) : null}
        </Card>
      </PanelSection>

      <PanelSection title={sale.items.length === 1 ? "Product" : "Products"}>
        <Card padding="none">
          <ul className="divide-border divide-y">
            {sale.items.map((item) => (
              <li
                className="flex items-center justify-between gap-3 px-4 py-3"
                key={item.productId}
              >
                <span className="flex min-w-0 items-center gap-3">
                  <ProductKindTile category={categories.get(item.productId)} />
                  <span className="text-body-sm truncate font-medium">
                    {item.name}
                  </span>
                </span>
                <span className="text-body-sm tabular-nums">
                  {formatMoney(Math.round(item.price * 100), sale.currency)}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </PanelSection>
    </div>
  );
}
