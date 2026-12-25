import { usd } from "@/components/landing/goods";
import { Prop } from "@/components/landing/prop";
import type { PropName } from "@/components/landing/prop-sizes";
import { cn } from "@/lib/utils";
import styles from "./shelf.module.css";

/** The white label on the shelf's edge. */
export function ShelfLabel({ name, price }: { name: string; price?: number }) {
  return (
    <p className="bg-card text-foreground mx-auto flex h-14 w-11/12 max-w-56 items-center justify-between gap-3 rounded-md px-3 text-start">
      <span className="text-label line-clamp-2 break-words">{name}</span>
      {price === undefined ? null : (
        <b className="text-title-2 tabular-nums">{usd(price, true)}</b>
      )}
    </p>
  );
}

/** One product standing on the shelf, over its label. */
export function ShelfSlot({
  className,
  label,
  name,
  price,
}: {
  className?: string;
  label: string;
  name: PropName;
  price: number;
}) {
  return (
    <li className={cn("flex flex-col justify-end", className)}>
      <div className={styles.stand}>
        <Prop name={name} sizes="(min-width: 1024px) 22vw, 60vw" />
      </div>
      <div className={styles.rail}>
        <ShelfLabel name={label} price={price} />
      </div>
    </li>
  );
}
