import { StorefrontIcon as Storefront } from "@phosphor-icons/react/ssr";
import { StatStrip } from "@/components/dashboard/home/stat-strip";
import { ProductKindTile } from "@/components/shared/product-kind-tile";
import { productStatusConfig } from "@/components/shared/status-config";
import {
  StaffListCard,
  StaffListRow,
} from "@/components/staff/staff-list-card";
import { IconTile } from "@/components/ui/icon-tile";
import { fetchAuthQuery } from "@/lib/auth-server";
import { formatMoney } from "@/lib/seller-stats";
import { api } from "../../../convex/_generated/api";

const count = (value: number) => value.toLocaleString("en-US");

export default async function StaffOverviewPage() {
  const overview = await fetchAuthQuery(api.platform.getStaffOverview);

  return (
    <div className="flex flex-col gap-6">
      <StatStrip
        stats={[
          {
            label: "People",
            value: count(overview.totalUsers),
            caption: "Every account on Flik",
          },
          {
            label: "Sellers",
            value: count(overview.sellerEnabledUsers),
            caption: `${count(overview.activeStores)} stores open`,
          },
          {
            label: "Live products",
            value: count(overview.liveProducts),
            caption: `${count(overview.totalProducts)} in all`,
          },
          {
            label: "Flik team",
            value: count(overview.internalTeam),
            caption: "Staff and admins",
          },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <StaffListCard
          empty="New stores show up here once sellers open them."
          href="/staff/sellers"
          linkLabel="All sellers"
          title="Newest stores"
        >
          {overview.recentStores.map((store) => (
            <StaffListRow
              detail={store.ownerName}
              figure={`${count(store.activeProducts)} live`}
              figureDetail={`${count(store.totalProducts)} in all`}
              key={store.slug}
              name={store.name}
              tile={<IconTile icon={Storefront} tone="violet" />}
            />
          ))}
        </StaffListCard>

        <StaffListCard
          empty="New products show up here once sellers add them."
          href="/staff/products"
          linkLabel="All products"
          title="Newest products"
        >
          {overview.recentProducts.map((product) => (
            <StaffListRow
              detail={product.storeName ?? product.ownerName}
              figure={formatMoney(Math.round(product.price * 100))}
              figureDetail={productStatusConfig[product.status].label}
              key={product._id}
              name={product.name}
              tile={<ProductKindTile category={product.category} />}
            />
          ))}
        </StaffListCard>
      </div>
    </div>
  );
}
