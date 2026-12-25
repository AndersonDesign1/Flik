import { StatStrip } from "@/components/dashboard/home/stat-strip";
import type { GoodId } from "@/components/landing/goods";
import { feeOn, GOODS } from "@/components/landing/goods";
import { ProductKindTile } from "@/components/shared/product-kind-tile";
import { StaffListRow } from "@/components/staff/staff-list-card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import type { Role } from "@/lib/roles";
import { getRolePresentation } from "@/lib/roles";
import { formatMoney } from "@/lib/seller-stats";
import { CATEGORY } from "./sample-sales";

const OWNED: { files: string; id: GoodId; store: string }[] = [
  { files: "3 files", id: "box", store: "Northwind Studio" },
  { files: "1 file", id: "font", store: "Oda Type" },
  { files: "12 files", id: "cass", store: "Low end" },
  { files: "2 files", id: "book", store: "Northwind Studio" },
  { files: "8 files", id: "can", store: "Garden film" },
];

/** More of a store's products, for windows with room for them. */
const MORE: [string, string, number, string][] = [
  ["Oda Script", "Fonts", 1600, "design"],
  ["Slide pack", "Templates", 1900, "templates"],
  ["Late set", "Presets", 900, "design"],
];

const OWNED_MORE: [string, string, string, string][] = [
  ["Late set", "Garden film", "6 files", "design"],
  ["Slide pack", "Northwind Studio", "1 file", "templates"],
  ["First scarf", "Craft club", "2 files", "ebooks"],
];

const PEOPLE: { does: string; name: string; role: Role }[] = [
  { does: "Buys", name: "Amara Obi", role: "user" },
  { does: "Buys and sells", name: "Jonas Weil", role: "user" },
  { does: "Sells", name: "Priya Nair", role: "user" },
  { does: "On the team", name: "Tobi Ade", role: "staff" },
  { does: "Buys", name: "Ida Lund", role: "user" },
  { does: "Buys", name: "Noor Aziz", role: "user" },
  { does: "Sells", name: "Lucía Prado", role: "user" },
  { does: "Buys and sells", name: "Efe Yıldız", role: "user" },
];

const TEAM: typeof PEOPLE = [
  { does: "Runs the platform", name: "Grace Moyo", role: "super_admin" },
  { does: "Looks after sellers", name: "Tobi Ade", role: "staff" },
  { does: "Looks after products", name: "Hana Sato", role: "staff" },
  { does: "Looks after users", name: "Rami Haddad", role: "staff" },
];

function People({ people, title }: { people: typeof PEOPLE; title: string }) {
  return (
    <Card className="flex flex-col gap-4">
      <p className="text-title-3">{title}</p>
      <ul className="flex flex-col gap-4">
        {people.map(({ does, name, role }) => {
          const { badgeVariant, label } = getRolePresentation(role);
          return (
            <StaffListRow
              detail={does}
              figure={<Badge variant={badgeVariant}>{label}</Badge>}
              key={name}
              name={name}
              tile={
                <Avatar className="size-8">
                  <AvatarFallback>
                    {name
                      .split(" ")
                      .map(([letter]) => letter)
                      .join("")}
                  </AvatarFallback>
                </Avatar>
              }
            />
          );
        })}
      </ul>
    </Card>
  );
}

/** What a buyer opens: everything they own. */
export function Library() {
  return (
    <Card className="flex flex-col gap-4">
      <p className="text-title-3">Ready to download</p>
      <ul className="flex flex-col gap-4">
        {OWNED.map(({ files, id, store }) => (
          <StaffListRow
            detail={store}
            figure={files}
            key={id}
            name={GOODS[id].name}
            tile={<ProductKindTile category={CATEGORY[id]} />}
          />
        ))}
        {OWNED_MORE.map(([name, store, files, category]) => (
          <StaffListRow
            detail={store}
            figure={files}
            key={name}
            name={name}
            tile={<ProductKindTile category={category} />}
          />
        ))}
      </ul>
    </Card>
  );
}

/** What a seller opens: their products, and what each sale leaves them. */
export function Products() {
  return (
    <Card className="flex flex-col gap-4">
      <p className="text-title-3">Your products</p>
      <ul className="flex flex-col gap-4">
        {(Object.keys(GOODS) as GoodId[]).map((id) => (
          <StaffListRow
            detail={GOODS[id].kind}
            figure={formatMoney(GOODS[id].price)}
            figureDetail={`You keep ${formatMoney(GOODS[id].price - feeOn(GOODS[id].price))}`}
            key={id}
            name={GOODS[id].name}
            tile={<ProductKindTile category={CATEGORY[id]} />}
          />
        ))}
        {MORE.map(([name, kind, price, category]) => (
          <StaffListRow
            detail={kind}
            figure={formatMoney(price)}
            figureDetail={`You keep ${formatMoney(price - feeOn(price))}`}
            key={name}
            name={name}
            tile={<ProductKindTile category={category} />}
          />
        ))}
      </ul>
    </Card>
  );
}

/** What staff open: everyone on Flik. */
export function Users() {
  return <People people={PEOPLE} title="Everyone on Flik" />;
}

/** What a super admin opens: the whole platform and its team. */
export function Platform() {
  return (
    <div className="flex flex-col-reverse gap-4 lg:flex-col">
      <StatStrip
        stats={[
          {
            caption: "Buying, selling or both",
            label: "People",
            value: "4,210",
          },
          { caption: "One each", label: "Open stores", value: "318" },
          { caption: "Live and drafts", label: "Products", value: "1,964" },
          { caption: "Staff and admins", label: "Flik team", value: "4" },
        ]}
      />
      <People people={TEAM} title="Flik team" />
    </div>
  );
}
