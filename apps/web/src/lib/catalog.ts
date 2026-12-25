export type ProductKind =
  "templates" | "courses" | "ebooks" | "software" | "design" | "other";

/** The categories buyers browse, matching what sellers pick for a product. */
export const CATALOG_CATEGORIES: Array<{
  description: string;
  name: string;
  slug: ProductKind;
}> = [
  {
    slug: "templates",
    name: "Templates",
    description: "Planners, docs and files ready to make your own.",
  },
  {
    slug: "courses",
    name: "Courses",
    description: "Lessons you take at your own pace.",
  },
  {
    slug: "ebooks",
    name: "eBooks",
    description: "Guides and books to read on any device.",
  },
  {
    slug: "software",
    name: "Software",
    description: "Apps, plugins and scripts that do one job well.",
  },
  {
    slug: "design",
    name: "Design assets",
    description: "Icons, textures, fonts, mockups and kits.",
  },
  {
    slug: "other",
    name: "Other",
    description: "Music, printables and everything else.",
  },
];

export function categoryName(slug: string): string {
  return (
    CATALOG_CATEGORIES.find((category) => category.slug === slug)?.name ??
    "Category"
  );
}
