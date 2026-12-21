"use client";

import {
  CompassIcon as Compass,
  DownloadSimpleIcon as Download,
  HeartIcon as Heart,
  SquaresFourIcon as LayoutGrid,
  ShoppingBagIcon as ShoppingBag,
} from "@phosphor-icons/react/ssr";
import { WorkspaceSidebar } from "@/components/shared/workspace-sidebar";

const GROUPS = [
  {
    label: "Menu",
    items: [
      { href: "/buy", label: "Overview", icon: LayoutGrid },
      { href: "/buy/discover", label: "Discover", icon: Compass },
      { href: "/buy/purchases", label: "Purchases", icon: ShoppingBag },
      { href: "/buy/library", label: "Library", icon: Download },
      { href: "/buy/wishlist", label: "Wishlist", icon: Heart },
    ],
  },
];

export function AccountSidebar() {
  return <WorkspaceSidebar groups={GROUPS} workspace="buy" />;
}
