"use client";

import {
  DesktopIcon as Desktop,
  MoonIcon as Moon,
  SunIcon as Sun,
} from "@phosphor-icons/react/ssr";
import type { ColorScheme } from "@/hooks/use-color-scheme";
import { SegmentedControl } from "./segmented-control";

const OPTIONS = [
  { icon: Desktop, label: "System", value: "system" },
  { icon: Sun, label: "Light", value: "light" },
  { icon: Moon, label: "Dark", value: "dark" },
] as const satisfies readonly {
  icon: typeof Sun;
  label: string;
  value: ColorScheme;
}[];

/**
 * System, Light or Dark. System comes first because it's the default: it
 * follows the device. Pair it with `useColorScheme`.
 */
export function ThemeSwitch({
  className,
  onChange,
  value,
}: {
  className?: string;
  onChange: (value: ColorScheme) => void;
  value: ColorScheme;
}) {
  return (
    <SegmentedControl
      className={className}
      label="Theme"
      onChange={onChange}
      options={[...OPTIONS]}
      value={value}
    />
  );
}
