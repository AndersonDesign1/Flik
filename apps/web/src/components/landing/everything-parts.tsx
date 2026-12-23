import Image from "next/image";
import type { ReactNode, Ref } from "react";
import type { GoodId } from "@/components/landing/goods";
import { GOODS, goodImage } from "@/components/landing/goods";
import { cn } from "@/lib/utils";
import styles from "./everything.module.css";

/** One compartment of the cabinet, with its plan on the shelf's edge below. */
export function Compartment({
  area,
  children,
  className,
  label,
  ref,
}: {
  area: string;
  children: ReactNode;
  className?: string;
  /** The label on the edge: a plan, if it isn't in every one. */
  label?: ReactNode;
  ref?: Ref<HTMLElement>;
}) {
  return (
    <article
      className={cn(
        styles.box,
        styles[area],
        "text-tint-foreground",
        className
      )}
      ref={ref}
    >
      {children}
      {label ? (
        <p
          className={cn(
            styles.label,
            "bg-card text-foreground text-label rounded-sm px-2 whitespace-nowrap"
          )}
        >
          {label}
        </p>
      ) : null}
    </article>
  );
}

export function Words({
  children,
  className,
  title,
}: {
  children: ReactNode;
  className?: string;
  title: string;
}) {
  return (
    <div className={cn(styles.words, className)}>
      <h3 className="font-display text-title-1 text-balance">{title}</h3>
      <p className="text-body-sm mt-1.5">{children}</p>
    </div>
  );
}

/** A product with its feet on the floor of its compartment. */
export function Standing({
  className,
  id,
  ref,
  sizes = "240px",
}: {
  className?: string;
  id: GoodId;
  ref?: Ref<HTMLImageElement>;
  sizes?: string;
}) {
  return (
    <Image
      alt={GOODS[id].alt}
      className={cn(styles.good, "select-none", className)}
      draggable={false}
      height={900}
      ref={ref}
      sizes={sizes}
      src={goodImage(id)}
      width={900}
    />
  );
}
