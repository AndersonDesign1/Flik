"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FlikLogo } from "@/components/brand/flik-logo";
import type { GoodId } from "@/components/landing/goods";
import { goodImage } from "@/components/landing/goods";
import { FooterLogo } from "@/components/storefront/footer-logo";
import { cn } from "@/lib/utils";
import styles from "./footer.module.css";

const GROUPS = [
  {
    title: "Sell",
    links: [
      { label: "Features", href: "/features" },
      { label: "Store layouts", href: "/your-store" },
      { label: "Dashboard tour", href: "/your-dashboard" },
      { label: "Pricing", href: "/pricing" },
      { label: "Start selling", href: "/signup" },
    ],
  },
  {
    title: "Shop",
    links: [
      { label: "Browse products", href: "/search" },
      { label: "Categories", href: "/categories" },
      { label: "Cart", href: "/cart" },
    ],
  },
  {
    title: "Your account",
    links: [
      { label: "Log in", href: "/login" },
      { label: "Library", href: "/buy/library" },
      { label: "Dashboard", href: "/sell" },
      { label: "Help", href: "/help" },
    ],
  },
];

/** Pages about someone’s store or an order. Flik stays small on these. */
const SHOPPING = ["/store", "/products", "/cart", "/checkout", "/order"];

const GOODS_ROW: GoodId[] = ["can", "cass", "box", "font", "book"];

const DEMO_NOTE = "Flik is a demo project. Payments run in test mode.";

function SmallFooter() {
  return (
    <footer className="border-border bg-muted border-t">
      <div className="text-body-sm text-muted-foreground mx-auto flex max-w-7xl flex-col gap-x-8 gap-y-2 px-6 py-6 md:flex-row md:items-center">
        <Link
          className="text-foreground flex min-h-11 items-center self-start"
          href="/"
        >
          <FlikLogo height={20} />
        </Link>
        <p className="md:me-auto">{DEMO_NOTE}</p>
        <nav aria-label="Footer">
          <ul className="flex flex-wrap gap-x-6">
            {[
              { label: "Browse products", href: "/search" },
              { label: "Library", href: "/buy/library" },
              { label: "Start selling", href: "/signup" },
            ].map(({ href, label }) => (
              <li key={href}>
                <Link
                  className="hover:text-foreground flex min-h-11 items-center transition-colors"
                  href={href}
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}

/** Products standing on the footer, for pages that have no shelf of their own. */
function GoodsOnTop() {
  return (
    <div
      className={cn(
        styles.goods,
        "mx-auto flex max-w-7xl justify-between px-2 [--good:min(8rem,30vw)] sm:px-6 sm:[--good:min(12rem,18vw)]"
      )}
    >
      {GOODS_ROW.map((id, order) => (
        <Image
          alt=""
          className={cn(order > 2 && "hidden sm:block")}
          height={192}
          key={id}
          src={goodImage(id)}
          width={192}
        />
      ))}
    </div>
  );
}

/** The shelf that runs along the bottom of Flik’s own pages. */
export function Footer() {
  const pathname = usePathname();
  if (
    SHOPPING.some(
      (base) => pathname === base || pathname.startsWith(`${base}/`)
    )
  ) {
    return <SmallFooter />;
  }
  // The home page ends on a shelf already, so its footer carries that one on.
  const home = pathname === "/";
  return (
    <>
      {home ? null : <GoodsOnTop />}
      <footer
        className={cn(
          styles.shelf,
          !home && styles.edge,
          "text-shelf-foreground"
        )}
      >
        <div className="mx-auto flex max-w-7xl flex-col gap-12 px-6 pt-14 pb-8 lg:gap-16 lg:pt-20">
          <div className="flex flex-col-reverse gap-12 lg:flex-row lg:items-end lg:justify-between lg:gap-20">
            <div className="w-full lg:max-w-xl">
              <FooterLogo />
            </div>
            <nav aria-label="Footer">
              <ul className="grid grid-cols-2 gap-x-8 gap-y-8 sm:grid-cols-3 lg:gap-x-14">
                {GROUPS.map(({ links, title }) => (
                  <li className="flex flex-col gap-2" key={title}>
                    <h2 className="text-label text-shelf-muted">{title}</h2>
                    <ul className="flex flex-col">
                      {links.map(({ href, label }) => (
                        <li key={href}>
                          <Link
                            className="text-body flex min-h-11 items-center whitespace-nowrap underline-offset-4 hover:underline lg:min-h-9"
                            href={href}
                          >
                            {label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
          <div className="text-body-sm text-shelf-muted flex flex-col gap-1 md:flex-row md:justify-between">
            <p>
              © {new Date().getFullYear()} Flik. Made for people who make
              things.
            </p>
            <p>{DEMO_NOTE}</p>
          </div>
        </div>
      </footer>
    </>
  );
}
