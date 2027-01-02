import type { VariantProps } from "class-variance-authority";
import { cva } from "class-variance-authority";
import type * as React from "react";
import { cn } from "@/lib/utils";

const calloutVariants = cva(
  "text-body-sm flex flex-wrap items-center gap-x-3 gap-y-2 text-pretty",
  {
    variants: {
      size: {
        default: "rounded-lg px-3 py-2",
        lg: "rounded-xl px-4 py-3",
      },
      tone: {
        danger: "bg-danger-subtle text-danger",
        warning: "bg-warning-subtle text-warning",
        info: "bg-info-subtle text-info",
        success: "bg-success-subtle text-success",
        brand: "bg-brand-soft text-brand-soft-foreground",
      },
    },
    defaultVariants: { size: "default", tone: "info" },
  }
);

/**
 * A short message in the flow of a page: a form that failed to save, a
 * balance that may be out of date, the demo notice. `danger` is announced
 * as an alert; pass `role="status"` where another tone appears after an
 * action. Keep it to a sentence or two, with at most one action after it. `lg` is for a notice across a whole page.
 */
function Callout({
  className,
  role,
  size,
  tone,
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof calloutVariants>) {
  return (
    <div
      className={cn(calloutVariants({ size, tone }), className)}
      data-slot="callout"
      role={role ?? (tone === "danger" ? "alert" : undefined)}
      {...props}
    />
  );
}

export { Callout, calloutVariants };
