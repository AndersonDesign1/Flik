import type { PlanId } from "@/components/landing/pricing-plans";

/** `true` has it, `false` doesn't, and words say how much. */
export type Has = boolean | string;

export interface Row {
  about: string;
  has: Record<PlanId, Has>;
  name: string;
  /** From docs/specs/feature-backlog.md: not built yet. */
  planned?: boolean;
}

const every = { business: true, pro: true, starter: true };
const paid = { business: true, pro: true, starter: false };
const top = { business: true, pro: false, starter: false };

export const TODAY: Row[] = [
  {
    about: "Taken from each sale. No sale, no fee.",
    has: { business: "3%", pro: "5%", starter: "7%" },
    name: "Fee per sale",
  },
  {
    about: "How long until the money is in your bank.",
    has: {
      business: "24 hours",
      pro: "24 hours",
      starter: "3–5 business days",
    },
    name: "Payouts",
  },
  { about: "As many as you like.", has: every, name: "Products" },
  {
    about: "One page, card details and done.",
    has: every,
    name: "Checkout",
  },
  {
    about: "Files land in the buyer’s library when they pay.",
    has: every,
    name: "File delivery",
  },
  {
    about: "Sales, customers and payouts in one place.",
    has: every,
    name: "Dashboard",
  },
  {
    about: "How fast we reply.",
    has: { business: "First in line", pro: "Priority", starter: "Standard" },
    name: "Email support",
  },
];

export const LATER: Row[] = [
  {
    about: "Four layouts, your colours, type and corners.",
    has: every,
    name: "Layouts and themes",
    planned: true,
  },
  {
    about: "Run your store on an address like shop.yourname.com.",
    has: paid,
    name: "Your own domain",
    planned: true,
  },
  {
    about: "A percentage or an amount off.",
    has: paid,
    name: "Discount codes",
    planned: true,
  },
  {
    about: "Others share your products and earn a cut.",
    has: paid,
    name: "Affiliate links",
    planned: true,
  },
  {
    about: "Several products together, for less.",
    has: paid,
    name: "Bundles",
    planned: true,
  },
  {
    about: "Run the store with other people.",
    has: top,
    name: "Team members",
    planned: true,
  },
  {
    about: "Connect Flik to your own code.",
    has: top,
    name: "API and webhooks",
    planned: true,
  },
  {
    about: "Take the Flik badge off your store.",
    has: top,
    name: "No Flik branding",
    planned: true,
  },
];
