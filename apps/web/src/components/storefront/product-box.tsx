import {
  BookOpenIcon as BookOpen,
  CodeIcon as Code,
  DownloadSimpleIcon as Download,
  GraduationCapIcon as GraduationCap,
  LayoutIcon as Layout,
  PaletteIcon as Palette,
} from "@phosphor-icons/react/ssr";
import type { Ref } from "react";
import type { ProductKind } from "@/lib/product-kind";
import { productKind } from "@/lib/product-kind";
import { cn } from "@/lib/utils";
import styles from "./product-box.module.css";

/** The picture on a box without a cover. */
export const KIND_MARKS = {
  courses: GraduationCap,
  design: Palette,
  ebooks: BookOpen,
  other: Download,
  software: Code,
  templates: Layout,
} as const;

/** The colour each kind of product is boxed in. */
export const KIND_PAINT: Record<ProductKind, string> = {
  courses: "var(--tint-sun)",
  design: "var(--tint-peach)",
  ebooks: "var(--tint-blue)",
  other: "var(--tint-sand)",
  software: "var(--tint-pink)",
  templates: "var(--tint-violet)",
};

const SPACES = /\s+/u;

/**
 * Longer words are printed smaller, so a name always fits the front. Three
 * words can take a line each, and still have to clear the picture below.
 */
export function printSize(name: string) {
  const words = name.trim().split(SPACES);
  const longest = Math.max(...words.map((word) => word.length));
  const largest = words.length > 2 ? 13.5 : 16;
  return Math.max(
    7,
    Math.min(largest, 104 / longest, 62 / Math.sqrt(name.length))
  );
}

/**
 * A product as a box standing on a shelf, with its cover on the front. Without
 * a cover, the box is printed with its name. It fills the width it's given.
 * The name must also be written next to it: the box itself is a picture.
 */
export function ProductBox({
  category,
  className,
  coverUrl,
  name,
  ref,
}: {
  category?: string;
  className?: string;
  coverUrl?: string | null;
  name: string;
  /** The box itself, to turn it with `--turn`. */
  ref?: Ref<HTMLDivElement>;
}) {
  const kind = productKind(category);
  const Mark = KIND_MARKS[kind];
  return (
    <div
      aria-hidden
      className={cn(styles.space, className)}
      style={
        {
          "--paint": KIND_PAINT[kind],
          "--print": `${printSize(name).toFixed(1)}cqw`,
        } as React.CSSProperties
      }
    >
      <div className={styles.box} ref={ref}>
        <div className={styles.shadow} />
        <div className={cn(styles.side, "font-display")}>
          <span>{name}</span>
        </div>
        <div className={styles.front}>
          {coverUrl ? (
            // biome-ignore lint/performance/noImgElement: covers come from file storage on another host, already sized by the seller.
            // biome-ignore lint/correctness/useImageSize: the box sets the size; covers vary in shape.
            <img alt="" loading="lazy" src={coverUrl} />
          ) : (
            <div className={cn(styles.print, "font-display")}>
              <span>{name}</span>
              <Mark weight="fill" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
