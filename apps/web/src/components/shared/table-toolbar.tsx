"use client";

import {
  DownloadSimpleIcon as Download,
  FunnelSimpleIcon as Filter,
  MagnifyingGlassIcon as SearchIcon,
} from "@phosphor-icons/react/ssr";
import type { ReactNode } from "react";
import { AnimatedIcon } from "@/components/ui/animated-icon";
import { Button } from "@/components/ui/button";

interface TableToolbarProps {
  /** Controls that narrow the rows, like a status switch, before the search. */
  filters?: ReactNode;
  onExport?: () => void;
  onFilter?: () => void;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  searchValue?: string;
  showExport?: boolean;
  showFilter?: boolean;
  title: string;
}

export function TableToolbar({
  filters,
  title,
  searchPlaceholder = "Search",
  searchValue = "",
  onSearchChange,
  onFilter,
  onExport,
  showFilter = true,
  showExport = true,
}: TableToolbarProps) {
  return (
    <div className="border-border/30 flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4">
      <h3 className="text-title-3 text-foreground">{title}</h3>
      <div className="flex flex-wrap items-center gap-3">
        {filters}
        <div className="relative">
          <SearchIcon
            aria-hidden
            className="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2"
          />
          <input
            aria-label={searchPlaceholder}
            className="border-border bg-background placeholder:text-muted-foreground focus:ring-ring h-9 w-44 rounded-lg border pr-3 pl-9 text-sm focus:ring-2 focus:ring-offset-1 focus:outline-none"
            onChange={(e) => onSearchChange?.(e.target.value)}
            placeholder={searchPlaceholder}
            type="text"
            value={searchValue}
          />
        </div>
        {showFilter ? (
          <Button
            className="h-9 gap-2"
            onClick={onFilter}
            size="sm"
            variant="quiet"
          >
            <Filter className="h-4 w-4" />
            Filter
          </Button>
        ) : null}
        {showExport ? (
          <Button
            className="h-9 gap-2"
            onClick={onExport}
            size="sm"
            variant="quiet"
          >
            <AnimatedIcon className="h-4 w-4" icon={Download} movement="drop" />
            Export
          </Button>
        ) : null}
      </div>
    </div>
  );
}
