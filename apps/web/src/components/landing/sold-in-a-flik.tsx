import { SaleCounter } from "@/components/landing/sale-counter";
import styles from "./sale.module.css";

export function SoldInAFlik() {
  return (
    <section className={styles.sale} id="sale">
      <SaleCounter>
        <h2 className="font-display text-display-lg lg:text-display-2xl">
          Sold in a Flik
        </h2>
        <p className="text-body lg:text-body-lg text-shelf-muted mt-3 max-w-md">
          Flick a card into the printer. That’s a sale, and the receipt shows
          what you keep.
        </p>
      </SaleCounter>
    </section>
  );
}
