import Image from "next/image";
import type { CSSProperties } from "react";
import type { StoreLayoutName } from "@/lib/store-theme/theme";
import { cn } from "@/lib/utils";
import styles from "./store-layout.module.css";

export interface StoreLayoutProduct {
  id: string;
  image: { alt: string; src: string };
  kind: string;
  name: string;
  /** Written out, like "$29". */
  price: string;
}

interface StoreLayoutProps {
  /** The store's one offer, like "Buy all five, $99". */
  action: string;
  className?: string;
  layout: StoreLayoutName;
  /** What the store sells, in a line. */
  line: string;
  name: string;
  /** The first one gets the best place. Five look best. */
  products: StoreLayoutProduct[];
}

type LayoutProps = Omit<StoreLayoutProps, "className" | "layout">;

function Picture({
  className,
  image,
  sizes,
}: {
  className?: string;
  image: StoreLayoutProduct["image"];
  sizes: string;
}) {
  return (
    <Image
      alt={image.alt}
      className={className}
      draggable={false}
      height={900}
      sizes={sizes}
      src={image.src}
      width={900}
    />
  );
}

/** A picture of the button, not one to press. */
function Action({ children }: { children: string }) {
  return (
    <p
      className={cn(
        styles.action,
        "bg-store-button text-store-button-foreground border-store-button-border rounded-store border font-semibold whitespace-nowrap tabular-nums"
      )}
    >
      {children}
    </p>
  );
}

/** Products stand on two boards, with their prices on the edge. */
function Shelf({ action, line, name, products }: LayoutProps) {
  const boards = [products.slice(0, 3), products.slice(3)];
  return (
    <div className={cn(styles.shelf, "bg-store-accent-soft")}>
      <header>
        <div>
          <h3 className={cn(styles.name, "font-store-display")}>{name}</h3>
          <p className={cn(styles.line, "text-store-accent-soft-foreground")}>
            {line}
          </p>
        </div>
        <Action>{action}</Action>
      </header>
      {boards.map((board) => (
        <ul key={board[0]?.id}>
          {board.map((product) => (
            <li key={product.id}>
              <Picture
                image={product.image}
                sizes="(min-width: 1024px) 320px, 34vw"
              />
              <p className="bg-store-accent text-store-accent-foreground text-balance">
                <span>{product.name}</span>
                <span className="tabular-nums">{product.price}</span>
              </p>
            </li>
          ))}
        </ul>
      ))}
    </div>
  );
}

/** A masthead from edge to edge, a cover story and the contents beside it. */
function Magazine({ action, line, name, products }: LayoutProps) {
  const [cover, ...rest] = products;
  return (
    <div className={styles.magazine}>
      <h3
        className={cn(styles.masthead, "font-store-display")}
        style={{ "--letters": Math.max(8, name.length) } as CSSProperties}
      >
        {name}
      </h3>
      <div className={styles.spread}>
        {cover ? (
          <div
            className={cn(
              styles.cover,
              "bg-store-accent text-store-accent-foreground rounded-store-card"
            )}
          >
            <Picture
              image={cover.image}
              sizes="(min-width: 1024px) 620px, 90vw"
            />
            <p className="font-store-display">{cover.name}</p>
            <p className="tabular-nums">
              {cover.kind}, {cover.price}
            </p>
          </div>
        ) : null}
        <div className={styles.contents}>
          <p className={cn(styles.line, "text-store-muted")}>{line}</p>
          <ul>
            {rest.map((product) => (
              <li className="border-store-border" key={product.id}>
                <Picture image={product.image} sizes="96px" />
                <span className="font-store-display">{product.name}</span>
                <span className="text-store-link tabular-nums">
                  {product.price}
                </span>
              </li>
            ))}
          </ul>
          <Action>{action}</Action>
        </div>
      </div>
    </div>
  );
}

/** Everything lies on one table, big and small, with price stickers. */
function Tabletop({ action, line, name, products }: LayoutProps) {
  return (
    <div className={cn(styles.tabletop, "bg-store-accent")}>
      <div className={cn(styles.sign, "bg-store-bg")}>
        <h3 className={cn(styles.name, "font-store-display")}>{name}</h3>
        <p className={cn(styles.line, "text-store-muted")}>{line}</p>
        <Action>{action}</Action>
      </div>
      <ul>
        {products.slice(0, 5).map((product) => (
          <li key={product.id}>
            <Picture
              image={product.image}
              sizes="(min-width: 1024px) 380px, 44vw"
            />
            <p className="bg-store-bg text-store-fg rounded-store">
              <span>{product.name}</span>
              <span className="text-store-link tabular-nums">
                {product.price}
              </span>
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** One line each, as big as they go. The one you point at shows its picture. */
function Index({ action, line, name, products }: LayoutProps) {
  return (
    <div className={styles.index}>
      <header className="border-store-border">
        <h3 className="font-store-display">{name}</h3>
        <p className="text-store-muted">{line}</p>
        <Action>{action}</Action>
      </header>
      <ul>
        {products.map((product) => (
          <li className="border-store-border" key={product.id}>
            <span className={cn(styles.entry, "font-store-display")}>
              {product.name}
            </span>
            <span className={cn(styles.kind, "text-store-muted")}>
              {product.kind}
            </span>
            <span
              className={cn(
                styles.entry,
                "font-store-display text-store-link tabular-nums"
              )}
            >
              {product.price}
            </span>
            <Picture
              className="bg-store-surface rounded-store-card"
              image={product.image}
              sizes="300px"
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

const LAYOUTS = {
  index: Index,
  magazine: Magazine,
  shelf: Shelf,
  tabletop: Tabletop,
} as const;

/**
 * A store's front page in one of its four layouts. Use it inside
 * `StoreThemeProvider`, which brings the colours, type and corners. It sizes
 * itself to its box, so a preview reads like the page.
 */
export function StoreLayout({ className, layout, ...page }: StoreLayoutProps) {
  const Layout = LAYOUTS[layout];
  return (
    <div
      className={cn(
        styles.store,
        "bg-store-bg text-store-fg font-store-body",
        className
      )}
      data-store-layout={layout}
    >
      <Layout {...page} />
    </div>
  );
}
