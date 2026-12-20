"use client";

import { DotsThreeIcon as MoreHorizontal } from "@phosphor-icons/react/ssr";
import { useState } from "react";
import type { StatusType } from "@/components/shared/status-config";
import { statusConfig } from "@/components/shared/status-config";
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

export interface Transaction {
  amount: string;
  customer: string;
  date: string;
  id: string;
  payment: string;
  product: string;
  status: StatusType;
  time: string;
}

interface TransactionsTableProps {
  onRowClick: (transaction: Transaction) => void;
  transactions: Transaction[];
}

export function TransactionsTable({
  transactions,
  onRowClick,
}: TransactionsTableProps) {
  const [searchValue, setSearchValue] = useState("");

  const filteredTransactions = transactions.filter(
    (tx) =>
      tx.customer.toLowerCase().includes(searchValue.toLowerCase()) ||
      tx.id.toLowerCase().includes(searchValue.toLowerCase()) ||
      tx.product.toLowerCase().includes(searchValue.toLowerCase())
  );

  return (
    <Card className="overflow-hidden p-0">
      <TableToolbar
        onSearchChange={setSearchValue}
        searchPlaceholder="Search"
        searchValue={searchValue}
        title="Recent Transactions"
      />

      <Table>
        <TableHeader>
          <TableRow className="border-border/30 hover:bg-transparent">
            <TableHead className="h-11 w-[100px] text-xs font-medium">
              ID ↕
            </TableHead>
            <TableHead className="h-11 text-xs font-medium">
              Customer ↕
            </TableHead>
            <TableHead className="h-11 text-xs font-medium">
              Product ↕
            </TableHead>
            <TableHead className="h-11 text-xs font-medium">Amount ↕</TableHead>
            <TableHead className="h-11 text-xs font-medium">Status ↕</TableHead>
            <TableHead className="h-11 text-xs font-medium">
              Payment ↕
            </TableHead>
            <TableHead className="h-11 text-xs font-medium">Date ↕</TableHead>
            <TableHead className="h-11 text-right text-xs font-medium">
              Action
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filteredTransactions.map((tx) => {
            const status = statusConfig[tx.status];
            return (
              <TableRow
                className="border-border/20 hover:bg-muted/50 cursor-pointer transition-colors"
                key={tx.id}
                onClick={() => onRowClick(tx)}
              >
                <TableCell className="py-4 font-medium">{tx.id}</TableCell>
                <TableCell className="py-4">{tx.customer}</TableCell>
                <TableCell className="text-muted-foreground py-4">
                  {tx.product}
                </TableCell>
                <TableCell className="py-4 font-semibold tabular-nums">
                  {tx.amount}
                </TableCell>
                <TableCell className="py-4">
                  <span
                    className={cn(
                      "inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium",
                      status.bg,
                      status.text,
                      status.border
                    )}
                  >
                    {tx.status}
                  </span>
                </TableCell>
                <TableCell className="text-muted-foreground py-4">
                  {tx.payment}
                </TableCell>
                <TableCell className="py-4">
                  <span className="text-foreground">{tx.date}</span>
                  <span className="text-muted-foreground ml-1.5 text-xs">
                    {tx.time}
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
                          onRowClick(tx);
                        }}
                      >
                        View details
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={(e) => {
                          e.stopPropagation();
                          navigator.clipboard.writeText(tx.id);
                        }}
                      >
                        Copy transaction ID
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={(e) => e.stopPropagation()}>
                        Download invoice
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </Card>
  );
}
