import Link from "next/link";
import { Button } from "@/components/ui/button";
import styles from "./pricing.module.css";

/** Under tags too small to say it: every level has all of this. */
export function PricingIncluded() {
  return (
    <div className={styles.plan}>
      <div className="flex flex-col gap-3">
        <ul className="text-body-sm flex flex-col gap-1.5">
          <li>Every feature, on every store</li>
          <li>No monthly fee</li>
          <li>Card processing is in the fee</li>
        </ul>
        <Button asChild className="h-11 w-full">
          <Link href="/signup">Start free</Link>
        </Button>
      </div>
    </div>
  );
}
