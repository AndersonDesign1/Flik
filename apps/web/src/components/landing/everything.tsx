import { Checkout } from "@/components/landing/checkout-scene";
import { DiscountCode } from "@/components/landing/code-scene";
import { Delivery } from "@/components/landing/delivery-scene";
import { AlsoInTheBox } from "@/components/landing/everything-also";
import { BestSellers } from "@/components/landing/everything-sales";
import styles from "./everything.module.css";

/** What Flik does for a seller, one scene laid over another. */
export function Everything() {
  return (
    <section className={styles.cabinet} id="everything">
      <noscript>
        <style>{"#everything [data-thrown]{display:none}"}</style>
      </noscript>
      <Checkout />
      <Delivery />
      <DiscountCode />
      <BestSellers />
      <AlsoInTheBox />
    </section>
  );
}
