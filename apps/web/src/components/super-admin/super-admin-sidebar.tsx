"use client";

import {
  SquaresFourIcon as LayoutGrid,
  GearSixIcon as Settings,
  ShieldCheckIcon as ShieldCheck,
  StorefrontIcon as Store,
  UsersIcon as Users,
} from "@phosphor-icons/react/ssr";
import { RoleSidebar } from "@/components/shared/role-sidebar";

const SUPER_ADMIN_NAV_ITEMS = [
  { href: "/super-admin", label: "Overview", icon: LayoutGrid },
  { href: "/super-admin/people", label: "People", icon: Users },
  { href: "/super-admin/admins", label: "Internal team", icon: ShieldCheck },
  { href: "/super-admin/sellers", label: "Sellers", icon: Store },
];

const SUPER_ADMIN_FOOTER_ITEMS = [
  { href: "/account/settings", label: "Settings", icon: Settings },
];

export function SuperAdminSidebar() {
  return (
    <RoleSidebar
      footerItems={SUPER_ADMIN_FOOTER_ITEMS}
      navItems={SUPER_ADMIN_NAV_ITEMS}
      title="Super Admin"
      titleShort="SA"
    />
  );
}
