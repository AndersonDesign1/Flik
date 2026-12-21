import type * as React from "react";

import { cn } from "@/lib/utils";

interface CardProps extends React.ComponentProps<"div"> {
  /** "none" for cards whose rows or tables run edge to edge. */
  padding?: "default" | "none";
}

function Card({ className, padding = "default", ...props }: CardProps) {
  return (
    <div
      className={cn(
        "border-border bg-surface-1 rounded-xl border",
        padding === "none" ? "overflow-hidden p-0" : "p-5",
        className
      )}
      data-slot="card"
      {...props}
    />
  );
}

function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("mb-4 flex items-center justify-between", className)}
      data-slot="card-header"
      {...props}
    />
  );
}

function CardTitle({ className, ...props }: React.ComponentProps<"h3">) {
  return (
    <h3
      className={cn("text-muted-foreground text-sm font-medium", className)}
      data-slot="card-title"
      {...props}
    />
  );
}

function CardDescription({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      className={cn("text-muted-foreground text-sm", className)}
      data-slot="card-description"
      {...props}
    />
  );
}

function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div className={cn("", className)} data-slot="card-content" {...props} />
  );
}

function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("mt-4 flex items-center", className)}
      data-slot="card-footer"
      {...props}
    />
  );
}

// Nested card for use inside detail views (smaller padding, uses bg-card)
function CardNested({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "border-border/40 bg-card rounded-xl border p-4",
        className
      )}
      data-slot="card-nested"
      {...props}
    />
  );
}

// List card with dividers for stacked items
function CardList({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "divide-border/40 border-border/40 bg-card divide-y rounded-xl border",
        className
      )}
      data-slot="card-list"
      {...props}
    />
  );
}

// List item for CardList
function CardListItem({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("flex items-center justify-between p-4", className)}
      data-slot="card-list-item"
      {...props}
    />
  );
}

export {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardList,
  CardListItem,
  CardNested,
  CardTitle,
};
