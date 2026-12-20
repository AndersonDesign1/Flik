"use client";

import { Badge } from "@/components/ui/badge";
import type { CatalogStatus } from "@/lib/design-catalog";
import { CATALOG_GROUPS, COMPONENT_CATALOG } from "@/lib/design-catalog";
import { COMPONENT_DEMOS } from "./component-demos";

const STATUS: Record<
  CatalogStatus,
  { label: string; variant: "secondary" | "brand" | "warning" }
> = {
  stable: { label: "Stable", variant: "secondary" },
  new: { label: "New", variant: "brand" },
  review: { label: "Review", variant: "warning" },
};

/** Renders `code` spans written with backticks in catalog descriptions. */
function Described({ text }: { text: string }) {
  const parts = text.split("`");
  return (
    <p className="text-body-sm text-muted-foreground max-w-2xl text-pretty">
      {parts.map((part, index) =>
        index % 2 === 1 ? (
          <code className="text-code text-foreground font-mono" key={part}>
            {part}
          </code>
        ) : (
          part
        )
      )}
    </p>
  );
}

export function ComponentCatalog() {
  return (
    <div className="flex flex-col gap-12">
      {CATALOG_GROUPS.map((group) => {
        const entries = COMPONENT_CATALOG.filter(
          (entry) => entry.group === group
        );
        if (entries.length === 0) {
          return null;
        }
        return (
          <div className="flex flex-col gap-4" key={group}>
            <h3 className="text-overline text-muted-foreground font-mono text-balance uppercase">
              {group}
            </h3>
            <div className="flex flex-col gap-4">
              {entries.map((entry) => {
                const Demo = COMPONENT_DEMOS[entry.slug];
                const status = STATUS[entry.status];
                return (
                  <article
                    aria-labelledby={`component-${entry.slug}`}
                    className="border-border bg-card flex flex-col gap-4 rounded-lg border p-5"
                    id={`component-${entry.slug}-card`}
                    key={entry.slug}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex flex-col gap-1">
                        <h4
                          className="text-title-3 text-balance"
                          id={`component-${entry.slug}`}
                        >
                          {entry.name}
                        </h4>
                        <Described text={entry.description} />
                      </div>
                      <div className="flex items-center gap-3">
                        <code className="text-data text-muted-foreground font-mono">
                          {entry.source}
                        </code>
                        <Badge variant={status.variant}>{status.label}</Badge>
                      </div>
                    </div>
                    <div className="bg-canvas rounded-md p-5">
                      <Demo />
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
