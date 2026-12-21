import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import type { TileTone } from "@/lib/product-kind";
import { cn } from "@/lib/utils";

const TONES: Record<TileTone, string> = {
  violet: "bg-tile-violet-bg text-tile-violet-fg",
  blue: "bg-tile-blue-bg text-tile-blue-fg",
  pink: "bg-tile-pink-bg text-tile-pink-fg",
  orange: "bg-tile-orange-bg text-tile-orange-fg",
  green: "bg-tile-green-bg text-tile-green-fg",
  gray: "bg-tile-gray-bg text-tile-gray-fg",
};

const SIZES = {
  sm: "size-8 rounded-md [&>svg]:size-4",
  md: "size-10 rounded-lg [&>svg]:size-5",
};

/**
 * A soft square of colour with a duotone icon, so rows scan by kind.
 * Tiles mark kinds, never state.
 */
export function IconTile({
  className,
  icon: Icon,
  size = "sm",
  tone,
}: {
  className?: string;
  icon: PhosphorIcon;
  size?: keyof typeof SIZES;
  tone: TileTone;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center",
        SIZES[size],
        TONES[tone],
        className
      )}
    >
      <Icon weight="duotone" />
    </span>
  );
}
