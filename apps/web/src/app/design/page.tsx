"use client";

import {
  MoonIcon as Moon,
  PlusIcon as Plus,
  SunIcon as Sun,
} from "@phosphor-icons/react/ssr";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ChartSamples } from "./chart-samples";

// Living reference for the Flik design system. The rules live in
// docs/design-system; this page renders the real tokens and components.

const COLOR_GROUPS: { title: string; tokens: string[] }[] = [
  {
    title: "Surfaces and text",
    tokens: [
      "background",
      "surface-1",
      "surface-2",
      "foreground",
      "muted-foreground",
      "border",
      "border-strong",
    ],
  },
  {
    title: "Brand",
    tokens: [
      "primary",
      "primary-violet-50",
      "primary-violet-900",
      "secondary",
      "secondary-strong",
      "accent",
      "accent-strong",
    ],
  },
  {
    title: "Status",
    tokens: [
      "success",
      "success-subtle",
      "warning",
      "warning-subtle",
      "danger",
      "danger-subtle",
      "info",
      "info-subtle",
    ],
  },
  {
    title: "Charts",
    tokens: ["chart-1", "chart-2", "chart-3", "chart-4", "chart-5"],
  },
];

const TYPE_STYLES = [
  {
    name: "display-xl",
    className:
      "font-display text-6xl leading-[1.05] font-bold tracking-[-0.03em]",
    sample: "Sell your digital products in a Flik.",
  },
  {
    name: "display-md",
    className: "font-display text-4xl leading-[1.15] font-semibold",
    sample: "Simple pricing that scales with you",
  },
  {
    name: "heading-2",
    className: "text-[28px] leading-tight font-semibold tracking-tight",
    sample: "Overview",
  },
  {
    name: "heading-4",
    className: "text-xl leading-snug font-semibold",
    sample: "Payout settings",
  },
  {
    name: "body",
    className: "text-base",
    sample: "Get your money in minutes, not days, with instant payouts.",
  },
  {
    name: "body-sm",
    className: "text-sm",
    sample: "Regular payout schedule to your connected bank account.",
  },
  {
    name: "caption",
    className: "text-muted-foreground text-xs font-medium",
    sample: "Updated 2 min ago",
  },
  {
    name: "code",
    className: "font-mono text-[13px]",
    sample: "flik.store/flik-qa-store",
  },
];

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-6">
      <h2 className="text-muted-foreground text-sm font-medium">{title}</h2>
      {children}
    </section>
  );
}

export default function DesignSystemPage() {
  const [dark, setDark] = useState(false);

  return (
    <div className={dark ? "dark" : ""}>
      <div className="bg-background text-foreground min-h-screen">
        <div className="mx-auto flex max-w-6xl flex-col gap-16 px-6 py-12">
          <header className="flex flex-wrap items-end justify-between gap-6">
            <div className="flex flex-col gap-2">
              <h1 className="font-display text-5xl font-bold tracking-tight">
                Flik design system
              </h1>
              <p className="text-muted-foreground max-w-xl">
                Tokens and components as they render in the app. Rules and
                usage:{" "}
                <code className="font-mono text-sm">docs/design-system</code>.
              </p>
            </div>
            <Button
              aria-label={dark ? "Show light theme" : "Show dark theme"}
              onClick={() => setDark((d) => !d)}
              variant="outline"
            >
              {dark ? <Sun /> : <Moon />}
              {dark ? "Light theme" : "Dark theme"}
            </Button>
          </header>

          <Section title="Colour">
            <div className="flex flex-col gap-8">
              {COLOR_GROUPS.map((group) => (
                <div className="flex flex-col gap-3" key={group.title}>
                  <h3 className="text-sm font-semibold">{group.title}</h3>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
                    {group.tokens.map((token) => (
                      <div className="flex flex-col gap-2" key={token}>
                        <div
                          className="border-border h-14 rounded-lg border"
                          style={{
                            background: `var(--${token}, var(--color-${token}))`,
                          }}
                        />
                        <p className="font-mono text-xs">{token}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </Section>

          <Section title="Type">
            <div className="divide-border divide-y">
              {TYPE_STYLES.map((style) => (
                <div
                  className="grid gap-2 py-4 sm:grid-cols-[140px_1fr] sm:items-baseline"
                  key={style.name}
                >
                  <span className="text-muted-foreground font-mono text-xs">
                    {style.name}
                  </span>
                  <span className={style.className}>{style.sample}</span>
                </div>
              ))}
            </div>
          </Section>

          <Section title="Buttons">
            <div className="flex flex-wrap items-center gap-3">
              <Button>Create product</Button>
              <Button variant="secondary">Save draft</Button>
              <Button variant="outline">Preview store</Button>
              <Button variant="ghost">Cancel</Button>
              <Button variant="destructive">Delete product</Button>
              <Button variant="link">View all orders</Button>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button size="sm">Small</Button>
              <Button>Default</Button>
              <Button size="lg">Start selling</Button>
              <Button aria-label="Add" size="icon" variant="outline">
                <Plus />
              </Button>
              <Button disabled>Publishing…</Button>
            </div>
          </Section>

          <Section title="Badges">
            <div className="flex flex-wrap gap-2">
              <Badge>New</Badge>
              <Badge variant="secondary">Draft</Badge>
              <Badge variant="outline">Digital</Badge>
              <Badge variant="brand">Pro plan</Badge>
              <Badge variant="success">Paid</Badge>
              <Badge variant="warning">Pending payout</Badge>
              <Badge variant="destructive">Refunded</Badge>
              <Badge variant="info">Processing</Badge>
            </div>
          </Section>

          <Section title="Cards and inputs">
            <div className="grid gap-6 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Total revenue</CardTitle>
                  <Badge variant="success">+12.4%</Badge>
                </CardHeader>
                <CardContent>
                  <p className="text-[28px] font-semibold tracking-tight tabular-nums">
                    $12,480.00
                  </p>
                </CardContent>
                <CardFooter className="text-muted-foreground text-sm">
                  vs. $11,103.00 last month
                </CardFooter>
              </Card>
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="ds-name">Product name</Label>
                  <Input id="ds-name" placeholder="e.g. Notion Planner…" />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="ds-price">Price</Label>
                  <Input aria-invalid defaultValue="0.50" id="ds-price" />
                  <p className="text-destructive text-xs">
                    Price must be at least $1.00.
                  </p>
                </div>
              </div>
            </div>
          </Section>

          <Section title="Charts">
            <ChartSamples />
          </Section>
        </div>
      </div>
    </div>
  );
}
