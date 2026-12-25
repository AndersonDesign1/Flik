import {
  CrownSimpleIcon as Crown,
  ShieldCheckIcon as ShieldCheck,
  ShoppingBagIcon as ShoppingBag,
  StorefrontIcon as Storefront,
} from "@phosphor-icons/react/ssr";
import {
  ADMIN_NAV,
  BUY_NAV,
  SELL_FOOTER,
  SELL_NAV,
  STAFF_NAV,
} from "@/components/shared/workspace-nav";
import type { Workspace } from "./shell";

/** The four areas of the dashboard, named and coloured as in its switcher. */
export const WORKSPACES = {
  buy: {
    ground: "blue",
    icon: ShoppingBag,
    label: "Buying",
    nav: BUY_NAV,
    tone: "blue",
  },
  sell: {
    ground: "pink",
    icon: Storefront,
    label: "Selling",
    nav: [...SELL_NAV, { items: SELL_FOOTER, label: "Help and settings" }],
    tone: "violet",
  },
  staff: {
    ground: "sand",
    icon: ShieldCheck,
    label: "Staff",
    nav: [STAFF_NAV],
    tone: "green",
  },
  admin: {
    ground: "sand",
    icon: Crown,
    label: "Super admin",
    nav: [ADMIN_NAV],
    tone: "orange",
  },
} satisfies Record<string, Workspace>;
