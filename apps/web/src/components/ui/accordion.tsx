"use client";

import { Accordion as AccordionPrimitive } from "@base-ui/react/accordion";
import { CaretDownIcon } from "@phosphor-icons/react/ssr";

import { cn } from "@/lib/utils";

type AccordionProps = Omit<
  AccordionPrimitive.Root.Props,
  "defaultValue" | "value" | "onValueChange" | "multiple"
> & {
  /** "single" opens one item at a time, "multiple" lets several stay open. */
  type?: "single" | "multiple";
  /** Kept for Radix call sites; Base UI items can always close again. */
  collapsible?: boolean;
  defaultValue?: string | string[];
  value?: string | string[];
  onValueChange?: (value: string[]) => void;
};

function toArray(v: string | string[] | undefined) {
  if (v === undefined) {
    return;
  }
  return Array.isArray(v) ? v : [v];
}

function Accordion({
  type = "single",
  collapsible: _collapsible,
  defaultValue,
  value,
  onValueChange,
  ...props
}: AccordionProps) {
  return (
    <AccordionPrimitive.Root
      data-slot="accordion"
      defaultValue={toArray(defaultValue)}
      multiple={type === "multiple"}
      onValueChange={
        onValueChange ? (next) => onValueChange(next as string[]) : undefined
      }
      value={toArray(value)}
      {...props}
    />
  );
}

function AccordionItem({ className, ...props }: AccordionPrimitive.Item.Props) {
  return (
    <AccordionPrimitive.Item
      className={cn("border-b last:border-b-0", className)}
      data-slot="accordion-item"
      {...props}
    />
  );
}

function AccordionTrigger({
  className,
  children,
  ...props
}: AccordionPrimitive.Trigger.Props) {
  return (
    <AccordionPrimitive.Header className="flex">
      <AccordionPrimitive.Trigger
        className={cn(
          "focus-visible:border-ring focus-visible:ring-ring/50 group/accordion-trigger flex flex-1 items-start justify-between gap-4 rounded-md py-4 text-start text-sm font-medium transition-[color,border-color,box-shadow] outline-none hover:underline focus-visible:ring-3 disabled:pointer-events-none disabled:opacity-50",
          className
        )}
        data-slot="accordion-trigger"
        {...props}
      >
        {children}
        <CaretDownIcon className="text-muted-foreground pointer-events-none size-4 shrink-0 translate-y-0.5 transition-transform duration-200 group-data-panel-open/accordion-trigger:rotate-180 motion-reduce:transition-none" />
      </AccordionPrimitive.Trigger>
    </AccordionPrimitive.Header>
  );
}

function AccordionContent({
  className,
  children,
  ...props
}: AccordionPrimitive.Panel.Props) {
  return (
    // One row that opens and closes, so what's below glides instead of jumping,
    // and one answer closes just as the next one opens.
    <AccordionPrimitive.Panel
      className="grid grid-rows-[1fr] text-sm transition-[grid-template-rows,opacity] duration-300 ease-out data-ending-style:grid-rows-[0fr] data-ending-style:opacity-0 data-starting-style:grid-rows-[0fr] data-starting-style:opacity-0 motion-reduce:transition-none"
      data-slot="accordion-content"
      {...props}
    >
      <div className="min-h-0 overflow-hidden">
        <div className={cn("pt-0 pb-4", className)}>{children}</div>
      </div>
    </AccordionPrimitive.Panel>
  );
}

export { Accordion, AccordionContent, AccordionItem, AccordionTrigger };
