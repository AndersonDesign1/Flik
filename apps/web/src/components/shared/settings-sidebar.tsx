"use client";

import {
  BellIcon as Bell,
  CreditCardIcon as CreditCard,
  UserIcon as User,
} from "@phosphor-icons/react/ssr";
import { WorkspaceSidebar } from "@/components/shared/workspace-sidebar";

const GROUPS = [
  {
    label: "Your account",
    items: [
      { href: "/settings", label: "Profile", icon: User },
      { href: "/settings/notifications", label: "Notifications", icon: Bell },
      { href: "/settings/billing", label: "Billing", icon: CreditCard },
    ],
  },
];

export function SettingsSidebar() {
  return <WorkspaceSidebar groups={GROUPS} workspace={null} />;
}
