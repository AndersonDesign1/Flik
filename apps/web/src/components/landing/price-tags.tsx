import Link from "next/link";
import { PricingBoard } from "@/components/landing/pricing-board";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import styles from "./pricing.module.css";
import screen from "./screen.module.css";

export function PriceTags() {
  return (
    <section
      className={cn(screen.screen, styles.section, "text-tint-foreground")}
      data-screen
      id="pricing"
    >
      <noscript>
        <style>
          {
            "#pricing [data-plan-more]{visibility:visible;grid-area:auto;margin-bottom:1.5rem}"
          }
        </style>
      </noscript>
      <div className={styles.head}>
        <h2 className="font-display text-display-md md:text-display-xl text-balance">
          Pick your price tag
        </h2>
        <p className="text-body-sm md:text-body text-pretty">
          Set your price and sales on the receipt. The tag that keeps you the
          most lifts itself up.
        </p>
      </div>
      <div className={styles.rail} />
      <PricingBoard />
      <div className={styles.compare}>
        <Button asChild className="h-11" variant="link">
          <Link href="/pricing">Compare plans</Link>
        </Button>
      </div>
      <span aria-hidden className={screen.foot} data-foot />
    </section>
  );
}
