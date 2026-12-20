"use client";

import {
  CaretLeftIcon as ChevronLeft,
  CaretRightIcon as ChevronRight,
} from "@phosphor-icons/react/ssr";
import { Button } from "@/components/ui/button";
import { PAGE_SIZE } from "./table-url-state";

/** Previous and next for a long table, with where the reader is. */
export function TablePager({
  label,
  onPageChange,
  page,
  pageCount,
  total,
}: {
  label: string;
  onPageChange: (page: number) => void;
  page: number;
  pageCount: number;
  total: number;
}) {
  if (pageCount <= 1) {
    return null;
  }
  const first = (page - 1) * PAGE_SIZE + 1;
  const last = Math.min(page * PAGE_SIZE, total);
  return (
    <nav
      aria-label={`${label} pages`}
      className="border-border/30 flex flex-wrap items-center justify-between gap-3 border-t px-5 py-3"
    >
      <p aria-live="polite" className="text-muted-foreground text-sm">
        {first.toLocaleString()}–{last.toLocaleString()} of{" "}
        {total.toLocaleString()}
      </p>
      <div className="flex gap-2">
        <Button
          className="min-h-11"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          size="sm"
          variant="outline"
        >
          <ChevronLeft aria-hidden className="size-4" />
          Previous
        </Button>
        <Button
          className="min-h-11"
          disabled={page >= pageCount}
          onClick={() => onPageChange(page + 1)}
          size="sm"
          variant="outline"
        >
          Next
          <ChevronRight aria-hidden className="size-4" />
        </Button>
      </div>
    </nav>
  );
}
