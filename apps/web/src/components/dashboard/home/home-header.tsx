"use client";

import {
  ArrowUpRightIcon as ArrowUpRight,
  PlusIcon as Plus,
} from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { firstName, greeting } from "@/lib/seller-home";

interface HomeHeaderProps {
  name?: string | null;
  storeName?: string;
  storeSlug?: string;
}

/**
 * "Good evening, Andy" with the store's name, a link to the live store and
 * the one main action. The greeting is set after mount, from the seller's
 * own clock, so the server and the browser never disagree.
 */
export function HomeHeader({ name, storeName, storeSlug }: HomeHeaderProps) {
  const [hello, setHello] = useState("Welcome back");
  useEffect(() => {
    setHello(greeting(new Date().getHours()));
  }, []);
  const first = firstName(name);

  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-1">
        <h2 className="text-title-2 text-balance">
          {first ? `${hello}, ${first}` : `${hello}`}
        </h2>
        {storeName ? (
          <p className="text-body-sm text-muted-foreground truncate">
            {storeName}
          </p>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {storeSlug ? (
          <Button asChild variant="outline">
            <Link
              href={`/store/${storeSlug}`}
              rel="noopener noreferrer"
              target="_blank"
            >
              View store
              <ArrowUpRight aria-hidden />
            </Link>
          </Button>
        ) : null}
        <Button asChild>
          <Link href="/dashboard/products/new">
            <Plus aria-hidden />
            Add product
          </Link>
        </Button>
      </div>
    </div>
  );
}
