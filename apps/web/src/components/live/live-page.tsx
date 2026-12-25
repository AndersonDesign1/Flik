"use client";

import Link from "next/link";
import { DemoBanner } from "@/components/shared/demo-banner";
import { GROUNDS } from "@/components/shared/page-ground";
import { ProductBox } from "@/components/storefront/product-box";
import { Skeleton } from "@/components/ui/skeleton";
import { useProductLooks } from "@/hooks/use-product-looks";
import { formatMoney } from "@/lib/seller-stats";
import { cn } from "@/lib/utils";
import { everyone, lookedAt, peopleLine, sourceName } from "./looked-at";
import { ShopFloor } from "./shop-floor";
import { TodaySteps } from "./today-steps";
import type { Here, Today } from "./use-live-store";
import { useLiveStore } from "./use-live-store";

function Products({ here }: { here: Here }) {
  const looks = useProductLooks();
  const products = lookedAt(here.people);
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-title-2 text-balance">What they’re looking at</h2>
      {products.length > 0 ? (
        <ul className="flex flex-col">
          {products.map((product) => (
            <li
              className="border-border flex items-center gap-4 border-b py-3 last:border-0"
              key={product.id}
            >
              <div className="w-12 shrink-0">
                <ProductBox
                  category={product.category}
                  coverUrl={looks.get(product.id)?.coverUrl}
                  name={product.name}
                />
              </div>
              <span className="text-body min-w-0 flex-1 truncate font-medium">
                {product.name}
              </span>
              <span className="text-body-sm shrink-0 tabular-nums">
                {product.people === 1 ? "1 person" : `${product.people} people`}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-body-sm text-muted-foreground text-pretty">
          When someone opens one of your products, it shows up here.
        </p>
      )}
    </section>
  );
}

function Sources({ today }: { today: Today }) {
  const most = Math.max(1, ...today.sources.map((source) => source.visits));
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-title-2 text-balance">Where they came from today</h2>
      {today.sources.length > 0 ? (
        <ul className="flex flex-col gap-4">
          {today.sources.map((source) => (
            <li className="flex flex-col gap-2" key={source.name}>
              <div className="text-body-sm flex justify-between gap-4">
                <span className="truncate font-medium">
                  {sourceName(source.name)}
                </span>
                <span className="tabular-nums">{source.visits}</span>
              </div>
              <div
                aria-hidden
                className="bg-tint-violet h-2 origin-left"
                style={{ width: `${(source.visits / most) * 100}%` }}
              />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-body-sm text-muted-foreground text-pretty">
          Share your store link, and see here which site sent people.
        </p>
      )}
    </section>
  );
}

function Loading() {
  return (
    <div aria-busy className="grid gap-10 px-4 py-6 sm:p-8 lg:grid-cols-2">
      <span className="sr-only" role="status">
        Looking into your store…
      </span>
      <Skeleton className="h-72" />
      <Skeleton className="h-72" />
    </div>
  );
}

/** The store right now, then the day so far. */
export function LivePage() {
  const { failed, here, today } = useLiveStore();
  const inBags = here?.cartMinor ?? 0;
  return (
    <>
      <div className={cn("isolate flex flex-col gap-10 pt-4", GROUNDS.blue)}>
        <div className="flex flex-col gap-1 px-4 sm:px-8">
          <h1 className="font-display text-display-md text-balance">
            {here ? peopleLine(everyone(here.counts)) : "Live"}
          </h1>
          <p className="text-body text-pretty tabular-nums">
            {inBags > 0
              ? `${formatMoney(inBags)} is sitting in their bags.`
              : "People show up here the moment they open your store."}
          </p>
        </div>
        {here ? <ShopFloor here={here} /> : null}
      </div>
      {failed ? (
        <p className="text-body-sm text-muted-foreground px-4 py-6 text-pretty sm:p-8">
          We couldn’t look into your store. Refresh the page to try again.
        </p>
      ) : null}
      {here && today ? (
        <div className="flex w-full max-w-400 flex-col gap-12 px-4 py-6 sm:p-8">
          <DemoBanner />
          <section className="flex flex-col gap-4">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="text-title-2 text-balance">
                Today, from the door to the sale
              </h2>
              <Link
                className="text-body-sm text-link underline-offset-4 hover:underline"
                href="/sell/analytics"
              >
                See your sales
              </Link>
            </div>
            <TodaySteps today={today} />
          </section>
          <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
            <Products here={here} />
            <Sources today={today} />
          </div>
          <p className="text-caption text-muted-foreground max-w-prose text-pretty">
            Flik counts visits without names, accounts or addresses, and forgets
            them after two days. Your own visits aren’t counted.
          </p>
        </div>
      ) : null}
      {failed || (here && today) ? null : <Loading />}
    </>
  );
}
