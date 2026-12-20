import type { ClassValue } from "clsx";
import { clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Flik's own scales, so tailwind-merge knows `text-title-1` is a size (not a
// colour) and `rounded-store` is a radius that replaces `rounded-lg`.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      radius: ["store", "store-card"],
      text: [
        "display-2xl",
        "display-xl",
        "display-lg",
        "display-md",
        "title-1",
        "title-2",
        "title-3",
        "body-lg",
        "body",
        "body-sm",
        "label",
        "caption",
        "metric-xl",
        "metric",
        "overline",
        "data",
        "code",
      ],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
