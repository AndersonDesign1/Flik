"use client";

import type { Icon } from "@phosphor-icons/react";
import {
  ArrowRightIcon as ArrowRight,
  ArrowsClockwiseIcon as ArrowsClockwise,
  BellIcon as Bell,
  CaretDownIcon as CaretDown,
  ChartLineUpIcon as ChartLineUp,
  CheckIcon as Check,
  DownloadSimpleIcon as DownloadSimple,
  GraduationCapIcon as GraduationCap,
  HouseIcon as House,
  MusicNotesIcon as MusicNotes,
  PackageIcon as Package,
  PlusIcon as Plus,
  StorefrontIcon as Storefront,
  UploadSimpleIcon as UploadSimple,
  WalletIcon as Wallet,
} from "@phosphor-icons/react/ssr";
import { useEffect, useState } from "react";
import type { IconMovement } from "@/components/ui/animated-icon";
import { AnimatedIcon, CopySwapIcon } from "@/components/ui/animated-icon";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const WEIGHTS: {
  icons: Icon[];
  note: string;
  size: "size-4" | "size-5" | "size-8";
  weight: "regular" | "fill" | "duotone" | "light" | "bold";
}[] = [
  {
    weight: "regular",
    size: "size-4",
    note: "The product default at 16px: buttons, rows, inputs, the sidebar.",
    icons: [House, Package, Wallet, ChartLineUp, Bell],
  },
  {
    weight: "fill",
    size: "size-4",
    note: "Only the active sidebar item.",
    icons: [House, Package, Wallet, ChartLineUp, Bell],
  },
  {
    weight: "duotone",
    size: "size-5",
    note: "Icon tiles and empty states, 18 to 22px.",
    icons: [DownloadSimple, GraduationCap, MusicNotes, Wallet, Package],
  },
  {
    weight: "light",
    size: "size-8",
    note: "Marketing pages, 32px and up.",
    icons: [Storefront, Wallet, ChartLineUp],
  },
  {
    weight: "bold",
    size: "size-4",
    note: "Only the copied tick.",
    icons: [Check],
  },
];

const TILES = [
  {
    icon: DownloadSimple,
    label: "Download",
    className: "bg-tile-violet-bg text-tile-violet-fg",
  },
  {
    icon: GraduationCap,
    label: "Course",
    className: "bg-tile-blue-bg text-tile-blue-fg",
  },
  {
    icon: Package,
    label: "Template",
    className: "bg-tile-pink-bg text-tile-pink-fg",
  },
  {
    icon: MusicNotes,
    label: "Audio",
    className: "bg-tile-orange-bg text-tile-orange-fg",
  },
  {
    icon: Wallet,
    label: "Payout",
    className: "bg-tile-green-bg text-tile-green-fg",
  },
  {
    icon: Storefront,
    label: "Physical",
    className: "bg-tile-gray-bg text-tile-gray-fg",
  },
] as const;

const MOVEMENTS: {
  icon: Icon;
  label: string;
  movement: IconMovement;
  use: string;
}[] = [
  { movement: "turn", icon: Plus, label: "New product", use: "Add, create" },
  {
    movement: "nudge",
    icon: ArrowRight,
    label: "Next step",
    use: "Go forward",
  },
  {
    movement: "lift",
    icon: UploadSimple,
    label: "Upload file",
    use: "Upload, send",
  },
  {
    movement: "drop",
    icon: DownloadSimple,
    label: "Download",
    use: "Download, save",
  },
  { movement: "ring", icon: Bell, label: "Notifications", use: "Alerts" },
  {
    movement: "spin",
    icon: ArrowsClockwise,
    label: "Refresh",
    use: "Sync, retry",
  },
];

function FlipDemo() {
  const [open, setOpen] = useState(false);
  return (
    <Button
      aria-expanded={open}
      onClick={() => setOpen((value) => !value)}
      variant="outline"
    >
      {open ? "Hide filters" : "Show filters"}
      <AnimatedIcon icon={CaretDown} movement="flip" />
    </Button>
  );
}

function CopyDemo() {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) {
      return;
    }
    const timer = window.setTimeout(() => setCopied(false), 1600);
    return () => window.clearTimeout(timer);
  }, [copied]);
  return (
    <Button onClick={() => setCopied(true)} variant="outline">
      <CopySwapIcon copied={copied} />
      {copied ? "Copied" : "Copy link"}
    </Button>
  );
}

export function IconTokens() {
  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-3">
        <h3 className="text-title-3 text-balance">Weights</h3>
        <div className="divide-border divide-y">
          {WEIGHTS.map((row) => (
            <div
              className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:gap-6"
              key={row.weight}
            >
              <span className="text-code w-24 shrink-0 font-mono">
                {row.weight}
              </span>
              <div className="flex w-48 shrink-0 items-center gap-4">
                {row.icons.map((IconComponent) => (
                  <IconComponent
                    aria-hidden="true"
                    className={row.size}
                    key={IconComponent.displayName}
                    weight={row.weight}
                  />
                ))}
              </div>
              <p className="text-body-sm text-muted-foreground text-pretty">
                {row.note}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <h3 className="text-title-3 text-balance">Icon tiles</h3>
        <p className="text-body-sm text-muted-foreground text-pretty">
          Each kind of product gets one soft hue, so tables scan by kind.
        </p>
        <div className="flex flex-wrap gap-4">
          {TILES.map((tile) => (
            <div className="flex flex-col items-center gap-2" key={tile.label}>
              <span
                className={cn(
                  "flex size-10 items-center justify-center rounded-md",
                  tile.className
                )}
              >
                <tile.icon
                  aria-hidden="true"
                  className="size-5"
                  weight="duotone"
                />
              </span>
              <span className="text-caption text-muted-foreground">
                {tile.label}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <h3 className="text-title-3 text-balance">Movements</h3>
        <p className="text-body-sm text-muted-foreground max-w-2xl text-pretty">
          Hover or tab to each button. The icon moves once with its control and
          stays still with reduced motion on.
        </p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {MOVEMENTS.map((item) => (
            <div
              className="border-border flex flex-col gap-3 rounded-lg border p-4"
              key={item.movement}
            >
              <span className="text-code font-mono">{item.movement}</span>
              <Button variant="outline">
                <AnimatedIcon icon={item.icon} movement={item.movement} />
                {item.label}
              </Button>
              <span className="text-caption text-muted-foreground">
                {item.use}
              </span>
            </div>
          ))}
          <div className="border-border flex flex-col gap-3 rounded-lg border p-4">
            <span className="text-code font-mono">flip</span>
            <FlipDemo />
            <span className="text-caption text-muted-foreground">
              Follows aria-expanded
            </span>
          </div>
          <div className="border-border flex flex-col gap-3 rounded-lg border p-4">
            <span className="text-code font-mono">copy swap</span>
            <CopyDemo />
            <span className="text-caption text-muted-foreground">
              Copy turns into a tick for 1.6s
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
