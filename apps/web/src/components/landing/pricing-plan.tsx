import Link from "next/link";
import type { PlanId } from "@/components/landing/pricing-plans";
import { PLAN_IDS, PLANS } from "@/components/landing/pricing-plans";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import styles from "./pricing.module.css";

/**
 * What comes with the chosen plan, under tags too small to say so. All three
 * share one cell, so switching never moves the page.
 */
export function PricingPlan({ shown }: { shown: PlanId }) {
  return (
    <div className={styles.plan}>
      {PLAN_IDS.map((id) => (
        <div
          className={cn(
            "col-start-1 row-start-1 flex flex-col gap-3",
            id !== shown && "invisible"
          )}
          data-plan-more
          key={id}
        >
          <ul className="text-body-sm flex flex-col gap-1.5">
            <li className="tabular-nums">{PLANS[id].payouts}</li>
            {PLANS[id].extras.map((extra) => (
              <li className="tabular-nums" key={extra}>
                {extra}
              </li>
            ))}
          </ul>
          <Button asChild className="mt-auto h-11 w-full">
            <Link href="/signup">{PLANS[id].action}</Link>
          </Button>
        </div>
      ))}
    </div>
  );
}
