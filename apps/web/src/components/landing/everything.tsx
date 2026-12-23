import { AlsoInTheBox } from "@/components/landing/everything-also";
import { DiscountCode } from "@/components/landing/everything-code";
import { BestSellers } from "@/components/landing/everything-sales";
import { Film } from "@/components/landing/film";
import { cn } from "@/lib/utils";
import styles from "./everything.module.css";
import screen from "./screen.module.css";

/**
 * A shop cabinet, one screen to a shelf: the checkout film, a staircase of
 * products, a tag on a string beside the delivery film, and the rest in type.
 */
export function Everything() {
  return (
    <section className={styles.cabinet} id="everything">
      <div className={cn(screen.screen, styles.wall, styles.first)} data-screen>
        <header className={styles.head}>
          <h2 className="font-display text-display-lg md:text-display-xl xl:text-display-2xl text-balance">
            Everything you need to sell
          </h2>
          <p className="text-body lg:text-body-lg text-shelf-muted mt-4 max-w-xs">
            It’s in every plan, unless the label says Pro or Business.
          </p>
        </header>
        <div className={cn(styles.checkout, "bg-tint-peach")}>
          <Film
            label="A customer pays on one page: the tax and the total fill in, then the file is theirs"
            name="checkout"
          />
        </div>
        <div className={cn(styles.plate, "bg-card text-foreground")}>
          <h3 className="font-display text-title-1 text-balance">
            One page, and it’s&nbsp;paid
          </h3>
          <p className="text-body-sm lg:text-body mt-1.5">
            Cards and phone wallets. Sales tax and currency follow the customer.
          </p>
          <p className="text-caption text-muted-foreground mt-2">
            Sample prices and tax rates.
          </p>
        </div>
      </div>
      <BestSellers />
      <div
        className={cn(screen.screen, styles.wall, styles.second)}
        data-screen
      >
        <DiscountCode />
        <div className={styles.delivery}>
          <div className={cn(styles.file, "bg-tint-violet")}>
            <Film
              label="A sale comes in and the file goes straight to the customer’s library"
              name="delivery"
            />
          </div>
          <div className={cn(styles.slip, "bg-card text-foreground")}>
            <h3 className="font-display text-title-2 sm:text-title-1 text-balance">
              Files arrive when they pay
            </h3>
            <p className="text-body-sm lg:text-body mt-1.5">
              Each one stays in the customer’s library, ready to download again.
            </p>
          </div>
        </div>
      </div>
      <AlsoInTheBox />
    </section>
  );
}
