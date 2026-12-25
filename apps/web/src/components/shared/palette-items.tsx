import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import { Command } from "cmdk";

/** A named group of results in the search palette. */
export function PaletteGroup({
  children,
  heading,
}: {
  children: React.ReactNode;
  heading: string;
}) {
  return (
    <Command.Group
      className="text-muted-foreground [&_[cmdk-group-heading]]:text-caption [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5"
      heading={heading}
    >
      {children}
    </Command.Group>
  );
}

/** One page in the search palette. */
export function PaletteItem({
  icon: Icon,
  label,
  onSelect,
  value,
}: {
  icon: PhosphorIcon;
  label: string;
  onSelect: () => void;
  value: string;
}) {
  return (
    <Command.Item
      className="text-foreground data-[selected=true]:bg-muted flex min-h-10 cursor-pointer items-center gap-2 rounded-md px-2 text-sm outline-none select-none"
      onSelect={onSelect}
      value={value}
    >
      <Icon aria-hidden className="text-muted-foreground size-4" />
      {label}
    </Command.Item>
  );
}
