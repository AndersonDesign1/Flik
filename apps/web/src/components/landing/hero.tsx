import { ClaimForm } from "@/components/landing/claim-form";
import type { GoodId } from "@/components/landing/goods";
import { ShelfSlot } from "@/components/landing/shelf-slot";
import { cn } from "@/lib/utils";
import screen from "./screen.module.css";
import styles from "./shelf.module.css";

const ROW: GoodId[] = ["box", "can", "font", "cass", "book"];

export function Hero() {
  return (
    <section
      className={cn(
        screen.screen,
        styles.wall,
        "text-shelf-foreground -mt-16 flex flex-col justify-between overflow-x-clip"
      )}
      data-screen
      id="top"
    >
      <div className={cn(styles.words, "px-5")}>
        <h1 className="font-display text-display-lg md:text-display-2xl max-w-[17ch] text-balance">
          Put what you make on the shelf
        </h1>
        <p className="text-body md:text-body-lg text-shelf-muted max-w-[44ch] text-pretty">
          Flik gives your templates, presets and courses a store and a checkout.
          Share one link and get paid.
        </p>
        <ClaimForm />
      </div>
      <ul className={styles.row}>
        {ROW.map((id, order) => (
          <ShelfSlot
            className={cn(styles.slot, "shrink-0 snap-center")}
            id={id}
            key={id}
            order={order}
            preload
          />
        ))}
      </ul>
    </section>
  );
}
