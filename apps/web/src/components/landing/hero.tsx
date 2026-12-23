import { ClaimForm } from "@/components/landing/claim-form";
import type { GoodId } from "@/components/landing/goods";
import { ShelfSlot } from "@/components/landing/shelf-slot";
import { cn } from "@/lib/utils";
import styles from "./shelf.module.css";

const ROW: GoodId[] = ["box", "can", "font", "cass", "book"];

export function Hero() {
  return (
    <section
      className={cn(
        styles.wall,
        "text-shelf-foreground flex min-h-[calc(100svh-4rem)] flex-col justify-between gap-8 overflow-x-clip pt-14 lg:pt-20"
      )}
      id="top"
    >
      <div className="flex w-full flex-col items-center gap-6 px-5 text-center">
        <h1 className="font-display text-display-lg md:text-display-2xl max-w-[17ch] text-balance">
          Put what you make on the shelf
        </h1>
        <p className="text-body-lg text-shelf-muted max-w-[44ch] text-pretty">
          Flik gives your templates, presets and courses a store and a checkout.
          Share one link and get paid.
        </p>
        <ClaimForm />
      </div>
      <ul className={styles.row}>
        {ROW.map((id, order) => (
          <ShelfSlot
            className="w-3/5 shrink-0 snap-center sm:w-2/5 lg:w-1/5 lg:max-w-72"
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
