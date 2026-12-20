import Link from "next/link";
import { Card } from "@/components/ui/card";
import type { ProductSales } from "@/lib/seller-stats";
import { formatMoney } from "@/lib/seller-stats";

/** The five best sellers, each with a thin meter against the top one. */
export function TopProducts({
  empty = "Your best sellers show up here after your first sale.",
  products,
  title = "Top products",
}: {
  empty?: string;
  products: ProductSales[];
  title?: string;
}) {
  const top = products[0]?.revenueMinor ?? 0;
  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-body-sm text-muted-foreground">{title}</h3>
        <Link
          className="text-body-sm text-link underline-offset-4 hover:underline"
          href="/dashboard/products"
        >
          All products
        </Link>
      </div>
      {products.length === 0 ? (
        <p className="text-body-sm text-muted-foreground py-6 text-center text-pretty">
          {empty}
        </p>
      ) : (
        <ol className="flex flex-col gap-4">
          {products.map((product) => (
            <li className="flex flex-col gap-2" key={product.productId}>
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-body-sm truncate font-medium">
                  {product.name}
                </span>
                <span className="text-body-sm shrink-0 tabular-nums">
                  {formatMoney(product.revenueMinor)}
                  <span className="text-muted-foreground">
                    {" "}
                    · {product.unitsSold}{" "}
                    {product.unitsSold === 1 ? "sale" : "sales"}
                  </span>
                </span>
              </div>
              <div
                aria-hidden
                className="bg-muted h-1 overflow-hidden rounded-full"
              >
                <div
                  className="bg-chart-1 h-full rounded-full"
                  style={{
                    width: `${top ? Math.max(4, (product.revenueMinor / top) * 100) : 0}%`,
                  }}
                />
              </div>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}
