"use client";

import type {
  CustomerStatusType,
  OrderStatusType,
  ProductStatusType,
  StatusType,
} from "@/components/shared/status-config";
import {
  customerStatusConfig,
  orderStatusConfig,
  productStatusConfig,
  statusConfig,
} from "@/components/shared/status-config";
import { cn } from "@/lib/utils";

interface StatusBadgeProps {
  className?: string;
  status: StatusType | ProductStatusType | CustomerStatusType | OrderStatusType;
  type?: "general" | "product" | "customer" | "order";
}

export function StatusBadge({
  status,
  type = "general",
  className,
}: StatusBadgeProps) {
  if (type === "product") {
    const config = productStatusConfig[status as ProductStatusType];
    if (!config) {
      return null;
    }

    return (
      <span
        className={cn(
          "inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium",
          config.bg,
          config.text,
          config.border,
          className
        )}
      >
        {config.label}
      </span>
    );
  }

  if (type === "customer") {
    const config = customerStatusConfig[status as CustomerStatusType];
    if (!config) {
      return null;
    }

    return (
      <span
        className={cn(
          "inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium",
          config.bg,
          config.text,
          config.border,
          className
        )}
      >
        {config.label}
      </span>
    );
  }

  if (type === "order") {
    const config = orderStatusConfig[status as OrderStatusType];
    if (!config) {
      return null;
    }

    return (
      <span
        className={cn(
          "inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium",
          config.bg,
          config.text,
          config.border,
          className
        )}
      >
        {config.label}
      </span>
    );
  }

  const config = statusConfig[status as StatusType];
  if (!config) {
    return null;
  }

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium",
        config.bg,
        config.text,
        config.border,
        className
      )}
    >
      {status}
    </span>
  );
}
