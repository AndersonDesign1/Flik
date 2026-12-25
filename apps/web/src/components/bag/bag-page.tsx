import type { ReactNode } from "react";
import { Prop } from "@/components/landing/prop";
import { ProductBox } from "@/components/storefront/product-box";
import { cn } from "@/lib/utils";
import styles from "./bag.module.css";

/** More than three don't fit in the picture. The list has them all. */
const FITS = 3;
const SIZES = "(min-width: 1024px) 28vw, 168px";

export interface BagItem {
  category?: string;
  id: string;
  image?: string;
  name: string;
}

/**
 * Buying, from the cart to the order, in one place: the bag with what you
 * picked sticking out of it, and the words beside it.
 */
export function BagPage({
  children,
  ground,
  items,
  mood,
}: {
  children: ReactNode;
  ground: string;
  items: BagItem[];
  /** "empty" lets the moth out, "paid" ties a balloon to the bag. */
  mood?: "empty" | "paid";
}) {
  return (
    <section className={cn(styles.page, ground)}>
      <div aria-hidden className={styles.place}>
        <div className={cn(styles.bag, mood === "paid" && styles.lifted)}>
          {mood === "paid" ? (
            <div className={styles.balloon}>
              <Prop name="balloon" preload sizes={SIZES} />
            </div>
          ) : null}
          <Prop name="bag-back" preload sizes={SIZES} />
          {mood === "empty" ? (
            <div className={styles.moth}>
              <Prop name="moth" preload sizes="120px" />
            </div>
          ) : null}
          <ul className={styles.goods}>
            {items.slice(0, FITS).map(({ category, id, image, name }) => (
              <li key={id}>
                <ProductBox category={category} coverUrl={image} name={name} />
              </li>
            ))}
          </ul>
          <div className={styles.front}>
            <Prop name="bag-front" preload sizes={SIZES} />
          </div>
        </div>
      </div>
      <div className={cn(styles.side, "bg-background text-foreground")}>
        <div className="flex w-full max-w-lg flex-col gap-8">{children}</div>
      </div>
    </section>
  );
}

/** The big line at the top of each of these pages. */
export function BagTitle({ children }: { children: ReactNode }) {
  return (
    <h1 className="font-display text-display-lg lg:text-display-2xl text-balance">
      {children}
    </h1>
  );
}

const money = new Intl.NumberFormat("en-US", {
  currency: "USD",
  style: "currency",
});

export const dollars = (amount: number) => money.format(amount);

/** One product in the bag, with room for something to do on its right. */
export function BagLine({
  action,
  item,
  price,
  seller,
}: {
  action?: ReactNode;
  item: BagItem;
  price: string;
  seller: string;
}) {
  return (
    <li className={cn(styles.line, "border-border border-b")}>
      <ProductBox
        category={item.category}
        coverUrl={item.image}
        name={item.name}
      />
      <div className="min-w-0">
        <p className="text-title-3 text-pretty break-words">{item.name}</p>
        <p className="text-body-sm text-muted-foreground truncate">{seller}</p>
        <p className="text-body-sm tabular-nums">{price}</p>
      </div>
      {action}
    </li>
  );
}

export function BagTotal({ children }: { children: string }) {
  return (
    <p className="text-title-1 flex items-baseline justify-between gap-4">
      Total <span className="tabular-nums">{children}</span>
    </p>
  );
}

/** Nothing to buy yet, on the cart and at the checkout. */
export function EmptyBag({ children }: { children: ReactNode }) {
  return (
    <BagPage ground="bg-tint-sand" items={[]} mood="empty">
      <div className="flex flex-col gap-3">
        <BagTitle>Nothing in here yet</BagTitle>
        <p className="text-body-lg text-muted-foreground text-pretty">
          Only a moth. Find something you like and put it in.
        </p>
      </div>
      {children}
    </BagPage>
  );
}
