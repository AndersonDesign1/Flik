const SLUG_DROP = /[^a-z0-9\s-]/gu;
const SLUG_SPACES = /\s+/gu;
const SLUG_DASHES = /-+/gu;
const SLUG_EDGES = /^-|-$/gu;

/** "Studio North!" becomes "studio-north", the store's web address. */
export function slugify(input: string) {
  return input
    .trim()
    .toLowerCase()
    .replace(SLUG_DROP, "")
    .replace(SLUG_SPACES, "-")
    .replace(SLUG_DASHES, "-")
    .replace(SLUG_EDGES, "");
}
