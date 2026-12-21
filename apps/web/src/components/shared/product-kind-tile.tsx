import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import {
  BookOpenIcon as BookOpen,
  CodeIcon as Code,
  DownloadSimpleIcon as Download,
  GraduationCapIcon as GraduationCap,
  LayoutIcon as Layout,
  PaletteIcon as Palette,
} from "@phosphor-icons/react/ssr";
import { IconTile } from "@/components/ui/icon-tile";
import type { ProductKind } from "@/lib/product-kind";
import { kindTone, productKind } from "@/lib/product-kind";

const ICONS: Record<ProductKind, PhosphorIcon> = {
  templates: Layout,
  courses: GraduationCap,
  ebooks: BookOpen,
  software: Code,
  design: Palette,
  other: Download,
};

/** A product's kind as a coloured tile, for rows without a cover image. */
export function ProductKindTile({
  category,
  size = "sm",
}: {
  category?: string;
  size?: "sm" | "md";
}) {
  return (
    <IconTile
      icon={ICONS[productKind(category)]}
      size={size}
      tone={kindTone(category)}
    />
  );
}
