"use client";

import { SegmentedControl } from "@/components/ui/segmented-control";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

/** Two or three currencies side by side, or a list when there are more. */
export function CurrencyPicker<T extends string>({
  className,
  disabled,
  onChange,
  options,
  value,
}: {
  className?: string;
  disabled?: boolean;
  onChange: (currency: T) => void;
  options: { label: string; value: T }[];
  value: T;
}) {
  if (options.length <= 3) {
    return (
      <SegmentedControl
        className={className}
        disabled={disabled}
        label="Currency"
        onChange={onChange}
        options={options}
        value={value}
      />
    );
  }
  return (
    <Select
      disabled={disabled}
      onValueChange={(picked) => {
        const option = options.find((entry) => entry.value === picked);
        if (option) {
          onChange(option.value);
        }
      }}
      value={value}
    >
      <SelectTrigger aria-label="Currency" className={className} size="lg">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
