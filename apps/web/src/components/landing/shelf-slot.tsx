import Image from "next/image";
import type { GoodId } from "@/components/landing/goods";
import { GOODS, goodImage, usd } from "@/components/landing/goods";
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
  id,
  order,
  preload,
}: {
  className?: string;
  id: GoodId;
  /** Its place in the row, when it is set down as the page opens. */
  order?: number;
  preload?: boolean;
}) {
  const { alt, name, price } = GOODS[id];
  return (
    <li className={cn("flex flex-col justify-end", className)}>
      <div className={styles.stand}>
        <Image
          alt={alt}
          className={cn("select-none", order !== undefined && styles.put)}
          draggable={false}
          height={640}
          loading={preload ? "eager" : undefined}
          sizes="(min-width: 1024px) 24vw, 70vw"
          src={goodImage(id)}
          style={{ "--n": order } as React.CSSProperties}
          width={640}
        />
      </div>
      <div className={styles.rail}>
        <ShelfLabel name={name} price={price} />
      </div>
    </li>
  );
}
