import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { IconTile } from "@/components/ui/icon-tile";
import type { TileTone } from "@/lib/product-kind";

/**
 * Stands in for an empty table, chart or page and points to the next step:
 * a tile, a plain title, one line on what happens next and one main action.
 */
export function EmptyState({
  action,
  className,
  description,
  headingLevel = 2,
  icon,
  title,
  tone = "gray",
}: {
  action?: ReactNode;
  className?: string;
  description: string;
  /** 1 when the state is the page's own title, as on a standalone page. */
  headingLevel?: 1 | 2;
  icon: PhosphorIcon;
  title: string;
  tone?: TileTone;
}) {
  const Heading = headingLevel === 1 ? "h1" : "h2";
  return (
    <Card className={className} padding="none">
      <div className="flex flex-col items-center gap-5 bg-[radial-gradient(var(--border)_1px,transparent_1px)] [background-size:16px_16px] px-6 py-12 text-center">
        <div className="flex flex-col items-center gap-3">
          <IconTile icon={icon} size="md" tone={tone} />
          <Heading className="text-title-3 text-foreground text-balance">
            {title}
          </Heading>
          <p className="text-body-sm text-muted-foreground max-w-sm text-pretty">
            {description}
          </p>
        </div>
        {action ? (
          <div className="flex flex-wrap justify-center gap-2">{action}</div>
        ) : null}
      </div>
    </Card>
  );
}
