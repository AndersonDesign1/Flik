import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import {
  ChartBarIcon as BarChart3,
  BellIcon as Bell,
  PackageIcon as Box,
  ChartLineUpIcon as ChartLineUp,
  CreditCardIcon as CreditCard,
  DownloadSimpleIcon as Download,
  FlagIcon as Flag,
  QuestionIcon as HelpCircle,
  SquaresFourIcon as LayoutGrid,
  ChatTextIcon as MessageSquare,
  ShieldCheckIcon as ShieldCheck,
  ShoppingBagIcon as ShoppingBag,
  StorefrontIcon as Storefront,
  UserIcon as User,
  UserListIcon as UserList,
  UsersIcon as Users,
} from "@phosphor-icons/react/ssr";

export interface WorkspaceNavItem {
  href: string;
  icon: PhosphorIcon;
  label: string;
}

export interface WorkspaceNavGroup {
  items: WorkspaceNavItem[];
  label: string;
}

/** Each workspace's pages, shared by its sidebar and the search palette. */
export const BUY_NAV: WorkspaceNavGroup[] = [
  {
    label: "Menu",
    items: [
      { href: "/buy", label: "Overview", icon: LayoutGrid },
      { href: "/buy/purchases", label: "Purchases", icon: ShoppingBag },
      { href: "/buy/library", label: "Library", icon: Download },
    ],
  },
];

/** Grouped by job: running the store, then the money it makes. */
export const SELL_NAV: WorkspaceNavGroup[] = [
  {
    label: "Store",
    items: [
      { href: "/sell", label: "Overview", icon: LayoutGrid },
      { href: "/sell/products", label: "Products", icon: Box },
      { href: "/sell/customers", label: "Customers", icon: Users },
    ],
  },
  {
    label: "Money",
    items: [
      { href: "/sell/payouts", label: "Payouts", icon: CreditCard },
      { href: "/sell/analytics", label: "Analytics", icon: BarChart3 },
    ],
  },
];

export const SELL_FOOTER: WorkspaceNavItem[] = [
  { href: "/sell/settings", label: "Store settings", icon: Storefront },
  { href: "/sell/help", label: "Help centre", icon: HelpCircle },
  { href: "/sell/feedback", label: "Feedback", icon: MessageSquare },
];

export const STAFF_NAV: WorkspaceNavGroup = {
  label: "Staff",
  items: [
    { href: "/staff", label: "Overview", icon: LayoutGrid },
    { href: "/staff/moderation", label: "Moderation", icon: Flag },
    { href: "/staff/users", label: "Users", icon: Users },
    { href: "/staff/sellers", label: "Sellers", icon: Storefront },
    { href: "/staff/products", label: "Products", icon: Box },
  ],
};

export const ADMIN_NAV: WorkspaceNavGroup = {
  label: "Admin",
  items: [
    { href: "/staff/admin", label: "Platform", icon: ChartLineUp },
    { href: "/staff/admin/people", label: "People", icon: UserList },
    { href: "/staff/admin/admins", label: "Internal team", icon: ShieldCheck },
    { href: "/staff/admin/sellers", label: "All stores", icon: Storefront },
  ],
};

export const SETTINGS_NAV: WorkspaceNavGroup[] = [
  {
    label: "Your account",
    items: [
      { href: "/settings", label: "Profile", icon: User },
      { href: "/settings/notifications", label: "Notifications", icon: Bell },
      { href: "/settings/billing", label: "Billing", icon: CreditCard },
    ],
  },
];
