import { ClaimForm } from "@/components/landing/claim-form";
import { NamedBox } from "@/components/landing/named-box";
import { ShelfSlot } from "@/components/landing/shelf-slot";
import { cn } from "@/lib/utils";
import screen from "./screen.module.css";
import styles from "./shelf.module.css";

const SLOT = cn(styles.slot, "hidden lg:flex");
const NEAR = cn(styles.slot, "hidden sm:flex");

export function ClaimYourSpace() {
  return (
    <section
      className={cn(
        screen.screen,
        styles.wall,
        "text-shelf-foreground flex flex-col justify-between overflow-x-clip"
      )}
      data-screen
      id="start"
    >
      <div className={cn(styles.words, "px-5")}>
        <h2 className="font-display text-display-md md:text-display-xl text-balance">
          There’s a space with your name on it
        </h2>
        <p className="text-body-lg text-shelf-muted">
          Starter is free. You pay 7% when you sell.
        </p>
        <ClaimForm />
      </div>
      <ul className="flex justify-center">
        <ShelfSlot className={SLOT} id="can" />
        <ShelfSlot className={NEAR} id="cass" />
        <NamedBox className="w-4/5 shrink-0 sm:w-64" />
        <ShelfSlot className={NEAR} id="font" />
        <ShelfSlot className={SLOT} id="book" />
      </ul>
    </section>
  );
}
