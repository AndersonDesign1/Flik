import { feeOn } from "@/components/landing/goods";

export const PLAN_IDS = ["starter", "pro", "business"] as const;
export type PlanId = (typeof PLAN_IDS)[number];

export interface Plan {
  action: string;
  extras: readonly string[];
  /** In cents. */
  monthly: number;
  name: string;
  payouts: string;
  /** Flik's share of each sale, in whole percent. */
  percent: number;
}

export const PLANS: Record<PlanId, Plan> = {
  starter: {
    action: "Start free",
    extras: [
      "Unlimited products",
      "Your logo, colours and themes",
      "Secure checkout and file delivery",
      "Sales dashboard",
    ],
    monthly: 0,
    name: "Starter",
    percent: 7,
    payouts: "Payouts in 3–5 business days.",
  },
  pro: {
    action: "Try Pro free for 1 month",
    extras: [
      "Your own domain",
      "Discount codes and affiliate links",
      "Worth it above $1,450 a month in sales",
    ],
    monthly: 2900,
    name: "Pro",
    percent: 5,
    payouts: "Payouts within 24 hours.",
  },
  business: {
    action: "Choose Business",
    extras: [
      "Team members",
      "API and webhooks",
      "No Flik branding on your store",
    ],
    monthly: 7900,
    name: "Business",
    percent: 3,
    payouts: "Payouts within 24 hours.",
  },
};

export interface Month {
  fee: number;
  keep: number;
  sales: number;
}

/** A month on one plan, in cents. The fee is rounded on each sale. */
export function monthOn(id: PlanId, price: number, count: number): Month {
  const { monthly, percent } = PLANS[id];
  const sales = price * count;
  const fee = feeOn(price, percent / 100) * count;
  return { fee, keep: sales - fee - monthly, sales };
}

/** The plans that keep the most. More than one when they tie. */
export function bestPlans(price: number, count: number): PlanId[] {
  const keeps = PLAN_IDS.map((id) => monthOn(id, price, count).keep);
  const most = Math.max(...keeps);
  return PLAN_IDS.filter((_, index) => keeps[index] === most);
}

/** Monthly sales, in cents, where the dearer plan starts to pay for itself. */
export function breakEven(cheaper: PlanId, dearer: PlanId): number {
  const from = PLANS[cheaper];
  const to = PLANS[dearer];
  return ((to.monthly - from.monthly) * 100) / (from.percent - to.percent);
}
