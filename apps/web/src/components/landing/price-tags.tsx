import Link from "next/link";
import { PricingBoard } from "@/components/landing/pricing-board";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import styles from "./pricing.module.css";

export function PriceTags() {
  return (
    <section
      className={cn(styles.section, "text-tint-foreground scroll-mt-16")}
      id="pricing"
    >
      <noscript>
        <style>
          {
            "#pricing [data-plan-more]{visibility:visible;grid-area:auto;margin-bottom:1.5rem}"
          }
        </style>
      </noscript>
      <div className="mx-auto flex flex-col items-center gap-4 px-5 pt-20 pb-10 text-center lg:pt-28">
        <h2 className="font-display text-display-md md:text-display-xl text-balance">
          Pick your price tag
        </h2>
        <p className="text-body-lg max-w-[52ch] text-pretty">
          Set your price and sales on the receipt. The tag that keeps you the
          most lifts itself up.
        </p>
      </div>
      <div className={styles.rail} />
      <PricingBoard />
      <div className={cn(styles.compare, "flex justify-center pb-16 lg:pb-20")}>
        <Button asChild className="h-11" variant="link">
          <Link href="/pricing">Compare plans</Link>
        </Button>
      </div>
    </section>
  );
}
