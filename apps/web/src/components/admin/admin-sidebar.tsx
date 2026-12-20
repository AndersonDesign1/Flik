"use client";

import {
  PulseIcon as Activity,
  WarningIcon as AlertTriangle,
  ChartBarIcon as BarChart3,
  PackageIcon as Box,
  CreditCardIcon as CreditCard,
  QuestionIcon as HelpCircle,
  SquaresFourIcon as LayoutGrid,
  ReceiptIcon as Receipt,
  GearSixIcon as Settings,
  StorefrontIcon as Store,
  UsersIcon as Users,
} from "@phosphor-icons/react/ssr";
import { RoleSidebar } from "@/components/shared/role-sidebar";

const ADMIN_NAV_ITEMS = [
  { href: "/admin", label: "Overview", icon: LayoutGrid },
  { href: "/admin/sellers", label: "Sellers", icon: Store },
  { href: "/admin/products", label: "Products", icon: Box },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/disputes", label: "Disputes", icon: AlertTriangle },
  { href: "/admin/platform-health", label: "Platform Health", icon: Activity },
  { href: "/admin/tax-compliance", label: "Tax & Compliance", icon: Receipt },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/admin/payouts", label: "Payouts", icon: CreditCard },
];

const ADMIN_FOOTER_ITEMS = [
  { href: "/admin/settings", label: "Settings", icon: Settings },
  { href: "/admin/help", label: "Help", icon: HelpCircle },
];

export function AdminSidebar() {
  return (
    <RoleSidebar
      footerItems={ADMIN_FOOTER_ITEMS}
      navItems={ADMIN_NAV_ITEMS}
      title="Admin Panel"
      titleShort="A"
    />
  );
}
