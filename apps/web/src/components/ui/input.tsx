import type * as React from "react";

import { cn } from "@/lib/utils";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      className={cn(
        "bg-surface-2 text-foreground flex h-10 w-full rounded-lg px-3 py-2 text-sm",
        "border-border-strong border shadow-sm",
        "transition-all duration-200",
        "placeholder:text-muted-foreground",
        "hover:border-foreground/40",
        "focus-visible:border-ring focus-visible:bg-surface-1 focus-visible:ring-ring focus-visible:ring-offset-background focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none",
        "aria-invalid:border-destructive aria-invalid:focus-visible:ring-destructive",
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
