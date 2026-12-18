import Link from "next/link";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";

interface DashboardListProps {
  children: ReactNode;
  title: string;
  viewAllHref?: string;
}

export function DashboardList({
  title,
  viewAllHref,
  children,
}: DashboardListProps) {
  return (
    <Card className="overflow-hidden p-0">
      <div className="border-border/30 flex items-center justify-between border-b px-5 py-4">
        <h3 className="text-foreground text-sm font-semibold">{title}</h3>
        {viewAllHref && (
          <Link
            className="text-muted-foreground hover:text-foreground text-sm font-medium"
            href={viewAllHref}
          >
            View all →
          </Link>
        )}
      </div>
      <div className="divide-border/30 divide-y">{children}</div>
    </Card>
  );
}

interface DashboardListItemProps {
  children: ReactNode;
  onClick?: () => void;
}

export function DashboardListItem({
  children,
  onClick,
}: DashboardListItemProps) {
  const className =
    "flex w-full items-center justify-between px-5 py-4 transition-colors hover:bg-muted/50";

  if (onClick) {
    return (
      <button className={className} onClick={onClick} type="button">
        {children}
      </button>
    );
  }

  return <div className={className}>{children}</div>;
}
