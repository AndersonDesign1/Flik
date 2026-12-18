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
        brand:
          "border-primary-violet-200 bg-primary-violet-50 text-primary-violet-900 dark:text-primary-violet-700",
        destructive: "bg-danger-subtle text-danger border-transparent",
        success: "bg-success-subtle text-success border-transparent",
        warning: "bg-warning-subtle text-warning border-transparent",
        info: "bg-info-subtle text-info border-transparent",
        accent:
          "border-accent-teal-200 bg-accent-teal-50 text-accent-teal-700 dark:text-accent-teal-700",
        outline: "border-border-strong text-foreground bg-transparent",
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
