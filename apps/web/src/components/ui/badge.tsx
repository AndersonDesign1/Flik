import type { VariantProps } from "class-variance-authority";
import { cva } from "class-variance-authority";
import type * as React from "react";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "focus:ring-ring inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:ring-2 focus:ring-offset-2 focus:outline-none",
  {
    variants: {
      variant: {
        default: "bg-foreground text-background border-transparent",
        secondary: "border-border bg-muted text-foreground",
        brand: "bg-brand-soft text-brand-soft-foreground border-transparent",
        destructive: "bg-danger-subtle text-danger border-transparent",
        success: "bg-success-subtle text-success border-transparent",
        warning: "bg-warning-subtle text-warning border-transparent",
        info: "bg-info-subtle text-info border-transparent",
        accent: "bg-success-subtle text-success border-transparent",
        outline: "border-border-strong text-foreground bg-transparent",
        // Store theme only: use inside StoreThemeProvider.
        store:
          "bg-store-accent-soft text-store-accent-soft-foreground rounded-store border-transparent",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

function Badge({
  className,
  variant,
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
