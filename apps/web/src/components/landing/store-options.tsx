import type { ReactNode } from "react";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

/** One group of native radios drawn as tiles, so the arrow keys just work. */
export function StoreOptions<T extends string>({
  className,
  legend,
  name,
  onChange,
  options,
  value,
}: {
  className: string;
  legend: string;
  name: string;
  onChange: (value: T) => void;
  options: readonly { content: ReactNode; value: T }[];
  value: T;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="text-label text-muted-foreground mb-2">
        {legend}
      </legend>
      <div className={cn("grid gap-2", className)}>
        {options.map((option) => (
          <Label className="relative block" key={option.value}>
            <input
              checked={option.value === value}
              className="peer absolute inset-0 size-full cursor-pointer appearance-none rounded-lg"
              name={name}
              onChange={() => onChange(option.value)}
              type="radio"
              value={option.value}
            />
            <span className="border-input peer-checked:bg-primary peer-checked:text-primary-foreground peer-checked:border-primary peer-focus-visible:ring-ring peer-focus-visible:ring-offset-background peer-hover:border-border-strong pointer-events-none relative flex h-full min-h-11 flex-col items-center justify-center gap-1 rounded-lg border px-1 py-1.5 transition-transform peer-focus-visible:ring-2 peer-focus-visible:ring-offset-2 peer-active:scale-97 motion-reduce:transform-none lg:flex-row lg:justify-start lg:gap-2.5 lg:px-3">
              {option.content}
            </span>
          </Label>
        ))}
      </div>
    </fieldset>
  );
}
