import { ClaimForm } from "@/components/landing/claim-form";
import { NamedBox } from "@/components/landing/named-box";
import { ShelfSlot } from "@/components/landing/shelf-slot";
import { cn } from "@/lib/utils";
import styles from "./shelf.module.css";

const SLOT = "hidden lg:flex lg:w-1/5 lg:max-w-72";

export function ClaimYourSpace() {
  return (
    <section
      className={cn(
        styles.wall,
        "text-shelf-foreground flex scroll-mt-16 flex-col gap-10 overflow-x-clip pt-24 lg:pt-32"
      )}
      id="start"
    >
      <div className="flex w-full flex-col items-center gap-5 px-5 text-center">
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
        <ShelfSlot
          className="hidden w-1/3 sm:flex lg:w-1/5 lg:max-w-72"
          id="cass"
        />
        <NamedBox className="w-4/5 sm:w-1/3 lg:w-1/5 lg:max-w-72" />
        <ShelfSlot
          className="hidden w-1/3 sm:flex lg:w-1/5 lg:max-w-72"
          id="font"
        />
        <ShelfSlot className={SLOT} id="book" />
      </ul>
    </section>
  );
}
