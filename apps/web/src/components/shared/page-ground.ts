/** The colour at the top of each dashboard page. */
export type Ground = "blue" | "peach" | "pink" | "sand" | "sun";

export const GROUNDS: Record<Ground, string> = {
  blue: "bg-ground-blue text-ground-foreground",
  peach: "bg-ground-peach text-ground-foreground",
  pink: "bg-ground-pink text-ground-foreground",
  sand: "bg-ground-sand text-ground-foreground",
  sun: "bg-ground-sun text-ground-foreground",
};

/** What `routes` says about the longest route that `pathname` sits under. */
export function matchRoute<T>(pathname: string, routes: Record<string, T>) {
  const [match] = Object.keys(routes)
    .filter((route) => pathname === route || pathname.startsWith(`${route}/`))
    .sort((a, b) => b.length - a.length);
  return match === undefined ? undefined : routes[match];
}
