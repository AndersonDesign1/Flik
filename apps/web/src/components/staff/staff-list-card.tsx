import Link from "next/link";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";

/**
 * A titled card of short rows with a link to the full table, for the
 * staff and admin overviews.
 */
export function StaffListCard({
  children,
  empty,
  href,
  linkLabel,
  title,
}: {
  children: ReactNode[];
  empty: string;
  href: string;
  linkLabel: string;
  title: string;
}) {
  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-title-3">{title}</h2>
        <Link
          className="text-body-sm text-link inline-flex min-h-11 items-center underline-offset-4 hover:underline sm:min-h-0"
          href={href}
        >
          {linkLabel}
        </Link>
      </div>
      {children.length === 0 ? (
        <p className="text-body-sm text-muted-foreground py-6 text-center text-pretty">
          {empty}
        </p>
      ) : (
        <ul className="flex flex-col gap-4">{children}</ul>
      )}
    </Card>
  );
}

/** One row: a tile, a name over a detail line, and a figure on the right. */
export function StaffListRow({
  detail,
  figure,
  figureDetail,
  name,
  tile,
}: {
  detail: string;
  figure: ReactNode;
  figureDetail?: string;
  name: string;
  tile: ReactNode;
}) {
  return (
    <li className="flex items-center gap-3">
      {tile}
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="text-body-sm truncate font-medium">{name}</span>
        <span className="text-caption text-muted-foreground truncate">
          {detail}
        </span>
      </div>
      <div className="flex shrink-0 flex-col items-end">
        <span className="text-body-sm tabular-nums">{figure}</span>
        {figureDetail ? (
          <span className="text-caption text-muted-foreground">
            {figureDetail}
          </span>
        ) : null}
      </div>
    </li>
  );
}
