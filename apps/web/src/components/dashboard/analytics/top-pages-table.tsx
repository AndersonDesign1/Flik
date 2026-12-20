"use client";

import { DotsThreeIcon as MoreHorizontal } from "@phosphor-icons/react/ssr";
import { useState } from "react";
import { TableToolbar } from "@/components/shared/table-toolbar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type { PageData } from "./page-detail";

interface TopPagesTableProps {
  onRowClick: (page: PageData) => void;
  pages: PageData[];
}

export function TopPagesTable({ pages, onRowClick }: TopPagesTableProps) {
  const [searchValue, setSearchValue] = useState("");

  const filteredPages = pages.filter(
    (page) =>
      page.title.toLowerCase().includes(searchValue.toLowerCase()) ||
      page.path.toLowerCase().includes(searchValue.toLowerCase())
  );

  return (
    <Card className="overflow-hidden p-0">
      <TableToolbar
        onSearchChange={setSearchValue}
        searchPlaceholder="Search"
        searchValue={searchValue}
        title="Top Performing Pages"
      />

      <Table>
        <TableHeader>
          <TableRow className="border-border/30 hover:bg-transparent">
            <TableHead className="h-11 text-xs font-medium">Page</TableHead>
            <TableHead className="h-11 text-right text-xs font-medium">
              Views
            </TableHead>
            <TableHead className="h-11 text-right text-xs font-medium">
              Bounce rate
            </TableHead>
            <TableHead className="h-11 text-right text-xs font-medium">
              Avg. Time
            </TableHead>
            <TableHead className="h-11 text-right text-xs font-medium">
              Trend
            </TableHead>
            <TableHead className="h-11 text-right text-xs font-medium">
              Action
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filteredPages.map((page) => (
            <TableRow
              className="border-border/20 hover:bg-muted/50 cursor-pointer transition-colors"
              key={page.path}
              onClick={() => onRowClick(page)}
            >
              <TableCell className="py-4">
                <div>
                  <div className="text-foreground font-medium">
                    {page.title}
                  </div>
                  <div className="text-muted-foreground text-xs">
                    {page.path}
                  </div>
                </div>
              </TableCell>
              <TableCell className="py-4 text-right font-semibold tabular-nums">
                {page.views}
              </TableCell>
              <TableCell className="text-muted-foreground py-4 text-right tabular-nums">
                {page.bounceRate}
              </TableCell>
              <TableCell className="text-muted-foreground py-4 text-right tabular-nums">
                {page.avgTime}
              </TableCell>
              <TableCell className="py-4 text-right">
                <span
                  className={cn(
                    "text-xs font-medium",
                    page.trend.startsWith("+")
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-red-500"
                  )}
                >
                  {page.trend}
                </span>
              </TableCell>
              <TableCell className="py-4 text-right">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      className="text-muted-foreground hover:text-foreground h-8 w-8"
                      onClick={(e) => e.stopPropagation()}
                      size="icon"
                      variant="ghost"
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      onClick={(e) => {
                        e.stopPropagation();
                        onRowClick(page);
                      }}
                    >
                      View details
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={(e) => {
                        e.stopPropagation();
                        window.open(page.path, "_blank");
                      }}
                    >
                      Open in browser
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={(e) => {
                        e.stopPropagation();
                        navigator.clipboard.writeText(page.path);
                      }}
                    >
                      Copy path
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}
