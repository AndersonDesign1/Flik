import type * as React from "react";
import { cn } from "@/lib/utils";

/** A key or shortcut, like ⌘K, set in the interface font on a quiet key cap. */
function Kbd({ className, ...props }: React.ComponentProps<"kbd">) {
  return (
    <kbd
      className={cn(
        "border-border bg-muted text-foreground inline-flex h-5 min-w-5 items-center justify-center rounded border px-1 font-sans text-xs font-medium whitespace-nowrap",
        className
      )}
      data-slot="kbd"
      {...props}
    />
  );
}

export { Kbd };
