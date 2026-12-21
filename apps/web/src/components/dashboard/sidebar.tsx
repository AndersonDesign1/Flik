"use client";

import {
  ChartBarIcon as BarChart3,
  PackageIcon as Box,
  CreditCardIcon as CreditCard,
  QuestionIcon as HelpCircle,
  SquaresFourIcon as LayoutGrid,
  ChatTextIcon as MessageSquare,
  StorefrontIcon as Storefront,
  UsersIcon as Users,
} from "@phosphor-icons/react/ssr";
import { WorkspaceSidebar } from "@/components/shared/workspace-sidebar";

const GROUPS = [
  {
    label: "Menu",
    items: [
      { href: "/sell", label: "Home", icon: LayoutGrid },
      { href: "/sell/products", label: "Products", icon: Box },
      { href: "/sell/analytics", label: "Analytics", icon: BarChart3 },
      { href: "/sell/customers", label: "Customers", icon: Users },
      { href: "/sell/payouts", label: "Payouts", icon: CreditCard },
    ],
  },
];

const FOOTER_ITEMS = [
  { href: "/sell/settings", label: "Store settings", icon: Storefront },
  { href: "/sell/help", label: "Help centre", icon: HelpCircle },
  { href: "/sell/feedback", label: "Feedback", icon: MessageSquare },
];

export function DashboardSidebar() {
  return (
    <WorkspaceSidebar
      footerItems={FOOTER_ITEMS}
      groups={GROUPS}
      workspace="sell"
    />
  );
}
