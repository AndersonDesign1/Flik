"use client";

import { Avatar as AvatarPrimitive } from "@base-ui/react/avatar";

import { cn } from "@/lib/utils";

const AVATAR_SIZES = {
  sm: "size-8 text-xs",
  md: "size-9 text-xs",
  lg: "size-16 text-lg",
} as const;

interface AvatarProps extends AvatarPrimitive.Root.Props {
  /** "square" for things like a store, "circle" for a person. */
  shape?: "circle" | "square";
  size?: keyof typeof AVATAR_SIZES;
}

function Avatar({
  className,
  shape = "circle",
  size = "md",
  ...props
}: AvatarProps) {
  return (
    <AvatarPrimitive.Root
      className={cn(
        "relative flex shrink-0 overflow-hidden",
        AVATAR_SIZES[size],
        shape === "square" ? "rounded-md" : "rounded-full",
        className
      )}
      data-slot="avatar"
      {...props}
    />
  );
}

function AvatarImage({ className, ...props }: AvatarPrimitive.Image.Props) {
  return (
    <AvatarPrimitive.Image
      className={cn("aspect-square size-full object-cover", className)}
      data-slot="avatar-image"
      {...props}
    />
  );
}

interface AvatarFallbackProps extends AvatarPrimitive.Fallback.Props {
  /** "brand" fills it with the brand colour, for initials that stand in. */
  tone?: "brand" | "muted";
}

function AvatarFallback({
  className,
  tone = "muted",
  ...props
}: AvatarFallbackProps) {
  return (
    <AvatarPrimitive.Fallback
      className={cn(
        "flex size-full items-center justify-center rounded-[inherit]",
        tone === "brand"
          ? "bg-brand text-brand-foreground font-semibold"
          : "bg-surface-2 text-muted-foreground font-medium",
        className
      )}
      data-slot="avatar-fallback"
      {...props}
    />
  );
}

export { Avatar, AvatarFallback, AvatarImage };
