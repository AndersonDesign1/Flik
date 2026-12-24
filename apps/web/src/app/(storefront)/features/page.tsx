import type { Metadata } from "next";
import Link from "next/link";
import { Bought } from "@/components/features/bought";
import { Drawer } from "@/components/features/drawer";
import { Folder } from "@/components/features/folder";
import { Looks } from "@/components/features/looks";
import { Payday } from "@/components/features/payday";
import { PriceIt } from "@/components/features/price-it";
import { Workbench } from "@/components/features/workbench";
import { Screens } from "@/components/landing/screens";
import { Button } from "@/components/ui/button";
import { Numbers, Orders } from "@/components/your-dashboard/panels";

export const metadata: Metadata = {
  title: "Features · Flik",
  description:
    "Sell files, deliver them, get paid, pick a layout and keep count. What Flik does today, and what’s next.",
};

export default function FeaturesPage() {
  return (
    <>
      <Screens />
      <Drawer />
      <Folder
        id="sell"
        line="Upload the files, set a price and publish. Enter 0 to give something away."
        title={
          <>
            <span>Name</span> <span>your price</span>
          </>
        }
      >
        <PriceIt />
      </Folder>
      <Folder
        id="deliver"
        line="Every file lands in the buyer’s library when they pay. If you archive a product, they keep it."
        title={
          <>
            <span>Paid, then</span> <span>delivered</span>
          </>
        }
      >
        <Bought />
      </Folder>
      <Folder
        action={
          <Button asChild size="lg">
            <Link href="/pricing">Compare plans</Link>
          </Button>
        }
        id="get-paid"
        line="Add your bank once. Your plan decides how fast the money gets there."
        title={
          <>
            <span>Sold on</span> <span>Monday</span>
          </>
        }
      >
        <Payday />
      </Folder>
      <Folder
        action={
          <Button asChild size="lg">
            <Link href="/your-store">Try the layouts</Link>
          </Button>
        }
        id="look-good"
        line="Pick one of four layouts, then your colours, type and corners. No two stores have to look alike."
        title={
          <>
            <span>Not just</span> <span>a new coat</span>
          </>
        }
      >
        <Looks />
      </Folder>
      <Folder
        action={
          <Button asChild size="lg" variant="quiet">
            <Link href="/your-dashboard">See the dashboard</Link>
          </Button>
        }
        id="keep-count"
        line="Every sale, customer and payout, with what each order left you."
        title={
          <>
            <span>Know what</span> <span>you made</span>
          </>
        }
      >
        <div className="text-foreground flex flex-col gap-4">
          <Numbers />
          <div className="max-lg:hidden">
            <Orders />
          </div>
        </div>
      </Folder>
      <Workbench />
    </>
  );
}
