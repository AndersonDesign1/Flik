"use client";

import { ArrowRightIcon as ArrowRight } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { GROUNDS } from "@/components/shared/page-ground";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { everyone, peopleLine } from "./looked-at";
import { ShopFloor } from "./shop-floor";
import { useLiveStore } from "./use-live-store";

/** The shop floor on Overview, with the day so far in a line. */
export function LivePeek() {
  const { here, today } = useLiveStore();
  if (!here) {
    return null;
  }
  return (
    <section
      className={cn(
        "isolate flex flex-col gap-6 overflow-hidden rounded-2xl pt-5",
        GROUNDS.blue
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 sm:px-8">
        <div>
          <h2 className="font-display text-display-md text-balance">
            {peopleLine(everyone(here.counts))}
          </h2>
          {today ? (
            <p className="text-body-sm tabular-nums">
              Today: {today.visits} visits, {today.orders} bought
            </p>
          ) : null}
        </div>
        <Button asChild variant="field">
          <Link href="/sell/live">
            See who’s here
            <ArrowRight aria-hidden />
          </Link>
        </Button>
      </div>
      <ShopFloor here={here} />
    </section>
  );
}
