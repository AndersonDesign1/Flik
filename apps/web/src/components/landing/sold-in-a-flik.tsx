import { SaleCounter } from "@/components/landing/sale-counter";
import { cn } from "@/lib/utils";
import styles from "./sale.module.css";

export function SoldInAFlik() {
  return (
    <section
      aria-labelledby="sale-title"
      className={styles.sale}
      data-screen
      id="sale"
    >
      <SaleCounter>
        <h2 className={cn(styles.title, "text-balance")} id="sale-title">
          Sold <span>in a Flik</span>
        </h2>
        <p className={cn(styles.lead, "text-balance lg:text-pretty")}>
          Every card is a sale. The receipt shows what you keep.
        </p>
      </SaleCounter>
    </section>
  );
}
