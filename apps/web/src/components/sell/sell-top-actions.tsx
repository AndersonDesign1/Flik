"use client";

import {
  CheckIcon as Check,
  LinkSimpleIcon as LinkIcon,
  PlusIcon as Plus,
} from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

const COPIED_FOR_MS = 2000;

/**
 * The selling top bar's actions: copy the store's link, and the one main
 * action, a new product (hidden while you're already making one).
 */
export function SellTopActions({ storeSlug }: { storeSlug: string }) {
  const pathname = usePathname();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) {
      return;
    }
    const timer = setTimeout(() => setCopied(false), COPIED_FOR_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    const url = `${window.location.origin}/store/${storeSlug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      toast.error(`We couldn’t copy the link. It’s ${url}`);
    }
  };

  return (
    <>
      <Button onClick={copy} size="compact" variant="quiet">
        {copied ? <Check aria-hidden /> : <LinkIcon aria-hidden />}
        {/* On phones only the icon shows, so the help answer still applies. */}
        <span className="sr-only sm:not-sr-only">
          {copied ? "Copied" : "Copy store link"}
        </span>
      </Button>
      <span aria-live="polite" className="sr-only">
        {copied ? "Store link copied" : ""}
      </span>
      {pathname === "/sell/products/new" ? null : (
        <Button asChild size="compact">
          <Link href="/sell/products/new">
            <Plus aria-hidden />
            <span className="sr-only sm:not-sr-only">New product</span>
          </Link>
        </Button>
      )}
    </>
  );
}
