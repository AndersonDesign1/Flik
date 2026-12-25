import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import type * as React from "react";

import { cn } from "@/lib/utils";

interface InputProps extends React.ComponentProps<"input"> {
  /** An icon inside the start of the field, like a search glass. */
  icon?: PhosphorIcon;
}

function Input({ className, icon: Icon, type, ...props }: InputProps) {
  if (Icon) {
    return (
      <div className={cn("relative w-full", className)}>
        <Icon
          aria-hidden
          className="text-muted-foreground pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2"
        />
        <BaseInput className="ps-9" type={type} {...props} />
      </div>
    );
  }
  return <BaseInput className={className} type={type} {...props} />;
}

function BaseInput({
  className,
  type,
  ...props
}: React.ComponentProps<"input">) {
  return (
    <input
      className={cn(
        "bg-surface-2 text-foreground flex h-11 w-full rounded-lg px-3 py-2 text-sm sm:h-10",
        "border-border-strong border shadow-sm",
        "transition-[background-color,border-color,color,box-shadow,opacity] duration-200",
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
