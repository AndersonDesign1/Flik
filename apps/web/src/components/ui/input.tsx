import type * as React from "react";

import { cn } from "@/lib/utils";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      className={cn(
        "bg-surface-2 text-foreground flex h-10 w-full rounded-lg px-3 py-2 text-sm",
        "border-border/50 border shadow-sm",
        "transition-all duration-200",
        "placeholder:text-muted-foreground",
        "hover:border-border/80 hover:bg-surface-2/80",
        "focus-visible:border-accent-500 focus-visible:bg-surface-1 focus-visible:ring-accent-500/20 focus-visible:ring-2 focus-visible:outline-none",
        "disabled:cursor-not-allowed disabled:opacity-50",
        "file:border-0 file:bg-transparent file:text-sm file:font-medium",
        className
      )}
      data-slot="input"
      type={type}
      {...props}
    />
  );
}

export { Input };
