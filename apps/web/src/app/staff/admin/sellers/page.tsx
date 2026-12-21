import { Card } from "@/components/ui/card";
import { fetchAuthQuery } from "@/lib/auth-server";
import { api } from "../../../../../convex/_generated/api";

export default async function SuperAdminSellersPage() {
  const sellers = await fetchAuthQuery(api.platform.listSellerPerformance);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h2 className="text-foreground text-2xl font-semibold">
          Seller performance
        </h2>
        <p className="text-muted-foreground text-sm">
          Cross-platform seller and store performance visibility.
        </p>
      </div>

      <Card className="overflow-hidden p-0">
        <div className="border-border/30 text-muted-foreground grid grid-cols-[2fr_2fr_1fr_1fr] border-b px-6 py-3 text-xs font-medium tracking-[0.14em] uppercase">
          <span>Store</span>
          <span>Owner</span>
          <span>Live</span>
          <span>Total</span>
        </div>
        {sellers.length === 0 ? (
          <div className="text-muted-foreground px-6 py-8 text-sm">
            No stores have been created yet.
          </div>
        ) : (
          sellers.map((seller) => (
            <div
              className="border-border/20 grid grid-cols-[2fr_2fr_1fr_1fr] border-b px-6 py-4 last:border-b-0"
              key={seller.slug}
            >
              <div className="flex flex-col gap-0.5">
                <span className="text-foreground text-sm font-medium">
                  {seller.name}
                </span>
                <span className="text-muted-foreground text-xs">
                  /store/{seller.slug}
                </span>
              </div>
              <span className="text-muted-foreground text-sm">
                {seller.ownerName}
              </span>
              <span className="text-foreground text-sm font-medium">
                {seller.activeProducts}
              </span>
              <span className="text-muted-foreground text-sm">
                {seller.totalProducts}
              </span>
            </div>
          ))
        )}
      </Card>
    </div>
  );
}
