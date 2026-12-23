import { Checkout } from "@/components/landing/everything-checkout";
import { DiscountCode } from "@/components/landing/everything-code";
import {
  Affiliates,
  Bundle,
  Team,
} from "@/components/landing/everything-extras";
import { CustomerLibrary } from "@/components/landing/everything-files";
import { Payout } from "@/components/landing/everything-payout";
import { Refund } from "@/components/landing/everything-refund";
import { BestSellers } from "@/components/landing/everything-sales";
import styles from "./everything.module.css";

/** What needs no showing goes on the bottom edge. */
const ALSO: { name: string; plan?: string }[] = [
  { name: "Unlimited products" },
  { name: "Digital and physical" },
  { name: "Once or as a membership" },
  { name: "Email your customers", plan: "Pro and Business" },
  { name: "Audit log", plan: "Business" },
];

/** A shop cabinet: every compartment is one thing that comes with the store. */
export function Everything() {
  return (
    <section className={styles.cabinet} id="everything">
      <div className={styles.inside}>
        <header className="mb-6 flex flex-wrap items-end justify-between gap-x-12 gap-y-3 lg:mb-8">
          <h2 className="font-display text-display-md md:text-display-xl text-balance">
            Everything you need to sell
          </h2>
          <p className="text-body lg:text-body-lg text-shelf-muted max-w-sm">
            It’s in every plan, unless the shelf label says Pro or Business.
          </p>
        </header>
        <div className={styles.grid}>
          <Checkout />
          <Payout />
          <DiscountCode />
          <CustomerLibrary />
          <BestSellers />
          <Bundle />
          <Affiliates />
          <Team />
          <Refund />
        </div>
        <ul className={styles.also}>
          {ALSO.map(({ name, plan }) => (
            <li
              className="bg-card text-foreground text-label rounded-md px-4 py-2"
              key={name}
            >
              {name}
              {plan ? (
                <span className="text-caption text-muted-foreground">
                  {plan}
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
