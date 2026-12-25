import type { ProductKind } from "@/lib/catalog";

/**
 * Each product kind gets one tile hue, so a long list scans by kind.
 * The hues are fixed by the design system: violet downloads, blue courses,
 * pink templates, orange presets and assets, gray everything else.
 */
export type TileTone = "violet" | "blue" | "pink" | "orange" | "green" | "gray";

export type { ProductKind } from "@/lib/catalog";

const KINDS: Record<ProductKind, { label: string; tone: TileTone }> = {
  templates: { label: "Template", tone: "pink" },
  courses: { label: "Course", tone: "blue" },
  ebooks: { label: "eBook", tone: "violet" },
  software: { label: "Software", tone: "violet" },
  design: { label: "Design asset", tone: "orange" },
  other: { label: "Digital download", tone: "gray" },
};

/** The kind a stored category maps to; unknown values count as "other". */
export function productKind(category: string | undefined): ProductKind {
  const key = (category ?? "").trim().toLowerCase();
  // Own keys only: "constructor" or "__proto__" must not count as kinds.
  return Object.hasOwn(KINDS, key) ? (key as ProductKind) : "other";
}

export const kindLabel = (category: string | undefined) =>
  KINDS[productKind(category)].label;

export const kindTone = (category: string | undefined) =>
  KINDS[productKind(category)].tone;
