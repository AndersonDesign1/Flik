/**
 * Payouts for the demo store. Demo orders never go through Bachs, so this
 * works out what Bachs would show from the orders themselves: a payout every
 * Monday for the week before, the last three days still pending, and one
 * made-up bank. Pure, so it is tested without a database.
 */

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEK_MS = 7 * DAY_MS;
const PENDING_DAYS = 3;
const HISTORY_SIZE = 50;

export const DEMO_BANK = {
  id: "demo_bank",
  label: "Demo Bank •••• 4821",
  currency: "USD",
  isDefault: true,
  isUsable: true,
} as const;

export interface DemoPaidOrder {
  /** Dollars when it's left out. */
  currency?: string;
  /** What the seller keeps: the order total less Flik's fee. */
  netMinor: number;
  paidAt: number;
}

/** Monday 00:00 UTC of the week that holds `time`. */
export function startOfWeek(time: number): number {
  const date = new Date(time);
  const day = (date.getUTCDay() + 6) % 7;
  return Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate() - day
  );
}

/** One currency's balance and weekly payouts, newest first. */
function moneyIn(currency: string, orders: DemoPaidOrder[], now: number) {
  const thisWeek = startOfWeek(now);
  const pendingFrom = now - PENDING_DAYS * DAY_MS;

  let pendingMinor = 0;
  let availableMinor = 0;
  const weeks = new Map<number, number>();
  for (const order of orders) {
    if (order.paidAt >= pendingFrom) {
      pendingMinor += order.netMinor;
    } else if (order.paidAt >= thisWeek) {
      availableMinor += order.netMinor;
    } else {
      const week = startOfWeek(order.paidAt);
      weeks.set(week, (weeks.get(week) ?? 0) + order.netMinor);
    }
  }

  const payouts = [...weeks]
    .filter(([, amountMinor]) => amountMinor > 0)
    .sort(([left], [right]) => right - left)
    .map(([week, amountMinor]) => ({
      id: `demo_payout_${currency}_${week}`,
      amountMinor,
      currency,
      status: "paid",
      createdAt: week + WEEK_MS,
      bank: DEMO_BANK.label,
    }));

  return {
    balance: { currency, availableMinor, pendingMinor },
    paidOut: {
      currency,
      amountMinor: payouts.reduce((sum, p) => sum + p.amountMinor, 0),
    },
    payouts,
  };
}

export function demoPayoutSummary(orders: DemoPaidOrder[], now: number) {
  const byCurrency = new Map<string, DemoPaidOrder[]>([["USD", []]]);
  for (const order of orders) {
    const currency = order.currency ?? "USD";
    const paid = byCurrency.get(currency);
    if (paid) {
      paid.push(order);
    } else {
      byCurrency.set(currency, [order]);
    }
  }
  const money = [...byCurrency].map(([currency, paid]) =>
    moneyIn(currency, paid, now)
  );

  return {
    connected: true as const,
    balances: money.map(({ balance }) => balance),
    banks: [{ ...DEMO_BANK }],
    payouts: money
      .flatMap(({ payouts }) => payouts)
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, HISTORY_SIZE),
    paidOut: money.map(({ paidOut }) => paidOut),
    paidOutComplete: true,
  };
}
