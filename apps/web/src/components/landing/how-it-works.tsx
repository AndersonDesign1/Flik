import { GOODS, keepOf, usd } from "@/components/landing/goods";
import { HowFilm } from "@/components/landing/how-film";
import { cn } from "@/lib/utils";
import styles from "./how-it-works.module.css";
import screen from "./screen.module.css";

const { price } = GOODS.box;

export function HowItWorks() {
  return (
    <section
      aria-labelledby="how-title"
      className={cn(screen.screen, styles.how)}
      data-screen
      id="how"
    >
      <HowFilm>
        <h2 className={cn(styles.title, "font-display")} id="how-title">
          <span>From file to </span>
          <span>first sale</span>
        </h2>
        <p
          className={cn(
            styles.facts,
            "text-body lg:text-title-1 text-shelf-muted lg:text-shelf-foreground text-pretty"
          )}
        >
          Upload it once, set a price and share one link. Sell it for{" "}
          {usd(price, true)} on Starter and you keep {usd(keepOf(price))}.
        </p>
      </HowFilm>
    </section>
  );
}
