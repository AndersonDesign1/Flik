import Link from "next/link";
import { FIRST_PERCENT } from "@/components/landing/goods";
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
      <div className={styles.head}>
        <h2 className="font-display text-display-md md:text-display-xl text-balance">
          Sell more, pay less
        </h2>
        <p className="text-body-sm md:text-body text-pretty">
          Set your price and sales on the receipt to see a steady month. Your
          first one starts at {FIRST_PERCENT}%, then drops as you sell.
        </p>
      </div>
      <div className={styles.rail} />
      <PricingBoard />
      <div className={styles.compare}>
        <Button asChild className="h-11" variant="link">
          <Link href="/pricing">See pricing</Link>
        </Button>
      </div>
      <span aria-hidden className={screen.foot} data-foot />
    </section>
  );
}
