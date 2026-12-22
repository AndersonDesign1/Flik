/**
 * Real numbers for the seller dashboard: paid orders and their buyers from
 * Convex, and the seller's balance, banks and payouts from Bachs.
 */

import { v } from "convex/values";
import { internal } from "./_generated/api";
import { authComponent } from "./auth";
import { bachsRequest, parseMoney } from "./lib/bachs";
import type { DemoPaidOrder } from "./lib/demo/payouts";
import { demoPayoutSummary } from "./lib/demo/payouts";
import { action, internalQuery, query } from "./lib/functions";
import { getPerson } from "./lib/people";
import type { Realm } from "./lib/realm";

/** Enough history for the dashboard; older sales still count in Bachs. */
const MAX_SALES = 1000;

const saleValidator = v.object({
  orderId: v.id("orders"),
  paidAt: v.number(),
  buyerId: v.string(),
  buyerName: v.string(),
  buyerEmail: v.string(),
  items: v.array(
    v.object({
      productId: v.id("products"),
      name: v.string(),
      price: v.number(),
    })
  ),
  currency: v.string(),
  amountMinor: v.number(),
  platformFeeMinor: v.number(),
});

/** The signed-in seller's paid orders, newest first, with who bought them. */
export const listMySales = query({
  args: {},
  returns: v.object({
    hasStore: v.boolean(),
    sales: v.array(saleValidator),
    truncated: v.boolean(),
  }),
  handler: async (ctx) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    if (!user) {
      return { hasStore: false, sales: [], truncated: false };
    }
    const store = await ctx.db
      .query("stores")
      .withIndex("by_owner_id", (q) => q.eq("ownerId", user._id))
      .first();

    const paid = await ctx.db
      .query("orders")
      .withIndex("by_seller_id_status_paid_at", (q) =>
        q.eq("sellerId", user._id).eq("status", "paid")
      )
      .order("desc")
      .take(MAX_SALES + 1);

    const buyers = new Map<string, { name: string; email: string }>();
    for (const order of paid) {
      if (!buyers.has(order.buyerId)) {
        // biome-ignore lint/performance/noAwaitInLoops: one lookup per distinct buyer
        const buyer = await getPerson(ctx, order.buyerId);
        buyers.set(order.buyerId, {
          name: buyer?.name || buyer?.email || "Deleted account",
          email: buyer?.email ?? "",
        });
      }
    }

    const sales = paid.slice(0, MAX_SALES).map((order) => {
      const buyer = buyers.get(order.buyerId);
      return {
        orderId: order._id,
        paidAt: order.paidAt ?? order.createdAt,
        buyerId: order.buyerId,
        buyerName: buyer?.name ?? "Deleted account",
        buyerEmail: buyer?.email ?? "",
        items: order.items,
        currency: order.currency,
        amountMinor: order.amountMinor,
        platformFeeMinor: order.platformFeeMinor,
      };
    });
    sales.sort((a, b) => b.paidAt - a.paidAt);

    return {
      hasStore: !!store,
      sales,
      truncated: paid.length > MAX_SALES,
    };
  },
});

interface BachsBalances {
  balances?: Array<{
    currency: string;
    available_balance?: string;
    pending_balance?: string;
    reserve_balance?: string;
  }>;
}

interface BachsPayout {
  amount?: string;
  created_at?: string;
  currency?: string;
  destination?: string | { id?: string } | null;
  id: string;
  source_currency?: string;
  status?: string;
  total_debited?: string;
}

interface BachsDestination {
  account_name?: string | null;
  account_number?: string | null;
  bank_name?: string | null;
  currency?: string | null;
  id: string;
  is_default?: boolean;
  is_usable?: boolean;
  type?: string | null;
}

const moneyValidator = v.object({
  currency: v.string(),
  availableMinor: v.number(),
  pendingMinor: v.number(),
});

const payoutValidator = v.object({
  id: v.string(),
  amountMinor: v.number(),
  currency: v.string(),
  status: v.string(),
  createdAt: v.union(v.number(), v.null()),
  bank: v.union(v.string(), v.null()),
});

const paidOutValidator = v.object({
  currency: v.string(),
  amountMinor: v.number(),
});

/** Bachs pages payouts by offset, at most 100 a page. */
const PAYOUT_PAGE_SIZE = 100;
/** Enough pages for any real store; past it the total is marked partial. */
const MAX_PAYOUT_PAGES = 50;
/** Rows shown in the payout history. */
const PAYOUT_HISTORY_SIZE = 50;
const PAID_PAYOUT_STATUSES = new Set(["completed", "paid"]);

interface PayoutPage {
  data?: BachsPayout[];
  items?: BachsPayout[];
  pagination?: { has_more?: boolean };
}

/**
 * Every payout on the account, newest first, walking Bachs's pages. A payout
 * made while we walk pushes the rest down a place, so the next page repeats
 * one we already have: each is kept once, by its id.
 */
async function listAllPayouts(ctx: { realm: Realm }, accountId: string) {
  const byId = new Map<string, BachsPayout>();
  for (let page = 0; page < MAX_PAYOUT_PAGES; page += 1) {
    // biome-ignore lint/performance/noAwaitInLoops: each page needs the last one's offset
    const data = await bachsRequest<PayoutPage>(
      ctx,
      `/v1/payouts?limit=${PAYOUT_PAGE_SIZE}&offset=${page * PAYOUT_PAGE_SIZE}`,
      { accountId }
    );
    const items = data.items ?? data.data ?? [];
    for (const payout of items) {
      byId.set(payout.id, payout);
    }
    const hasMore =
      data.pagination?.has_more ?? items.length === PAYOUT_PAGE_SIZE;
    if (!hasMore || items.length === 0) {
      return { payouts: [...byId.values()], complete: true };
    }
  }
  return { payouts: [...byId.values()], complete: false };
}

/** What has reached the seller's banks, per currency. */
function sumPaidOut(payouts: BachsPayout[]) {
  const totals = new Map<string, number>();
  for (const payout of payouts) {
    if (PAID_PAYOUT_STATUSES.has(payout.status ?? "")) {
      const currency = payout.currency ?? payout.source_currency ?? "USD";
      totals.set(
        currency,
        (totals.get(currency) ?? 0) + (parseMoney(payout.amount) ?? 0)
      );
    }
  }
  return [...totals].map(([currency, amountMinor]) => ({
    currency,
    amountMinor,
  }));
}

const bankValidator = v.object({
  id: v.string(),
  label: v.string(),
  currency: v.union(v.string(), v.null()),
  isDefault: v.boolean(),
  isUsable: v.boolean(),
});

/** Shows only the end of an account number. */
function maskAccountNumber(value: string | null | undefined) {
  if (!value) {
    return null;
  }
  return `•••• ${value.slice(-4)}`;
}

function bankLabel(destination: BachsDestination) {
  const parts = [
    destination.bank_name,
    maskAccountNumber(destination.account_number),
  ].filter(Boolean);
  return parts.length > 0
    ? parts.join(" ")
    : (destination.type ?? "Payout destination");
}

function destinationId(destination: BachsPayout["destination"]) {
  if (!destination) {
    return null;
  }
  return typeof destination === "string"
    ? destination
    : (destination.id ?? null);
}

type PayoutSummary =
  | { connected: false }
  | {
      connected: true;
      balances: Array<{
        currency: string;
        availableMinor: number;
        pendingMinor: number;
      }>;
      banks: Array<{
        id: string;
        label: string;
        currency: string | null;
        isDefault: boolean;
        isUsable: boolean;
      }>;
      payouts: Array<{
        id: string;
        amountMinor: number;
        currency: string;
        status: string;
        createdAt: number | null;
        bank: string | null;
      }>;
      paidOut: Array<{ currency: string; amountMinor: number }>;
      paidOutComplete: boolean;
    };

/** The demo seller's paid orders, for the made-up payout history. */
export const listMyDemoPaidOrders = internalQuery({
  args: {},
  handler: async (ctx): Promise<DemoPaidOrder[]> => {
    if (ctx.realm !== "demo" || !ctx.viewer) {
      return [];
    }
    const sellerId = ctx.viewer._id;
    const paid = await ctx.db
      .query("orders")
      .withIndex("by_seller_id_status_paid_at", (q) =>
        q.eq("sellerId", sellerId).eq("status", "paid")
      )
      .collect();
    return paid.map((order) => ({
      netMinor: order.amountMinor - order.platformFeeMinor,
      paidAt: order.paidAt ?? order.createdAt,
    }));
  },
});

/**
 * The seller's money in Bachs: what is available and pending, the banks it
 * can go to, and recent payouts. Read live, since Bachs is the ledger.
 */
export const getMyPayoutSummary = action({
  args: {},
  returns: v.union(
    v.object({ connected: v.literal(false) }),
    v.object({
      connected: v.literal(true),
      balances: v.array(moneyValidator),
      banks: v.array(bankValidator),
      payouts: v.array(payoutValidator),
      paidOut: v.array(paidOutValidator),
      paidOutComplete: v.boolean(),
    })
  ),
  handler: async (ctx): Promise<PayoutSummary> => {
    if (ctx.realm === "demo") {
      const orders: DemoPaidOrder[] = await ctx.runQuery(
        internal.dashboard.listMyDemoPaidOrders,
        {}
      );
      return demoPayoutSummary(orders, Date.now());
    }
    const store: { bachsAccountId: string | null } | null = await ctx.runQuery(
      internal.payments.getMyStoreForPayouts,
      {}
    );
    const accountId = store?.bachsAccountId;
    if (!accountId) {
      return { connected: false as const };
    }

    const [balanceData, payoutData, destinationData] = await Promise.all([
      bachsRequest<BachsBalances>(ctx, "/v1/balances", { accountId }),
      listAllPayouts(ctx, accountId),
      bachsRequest<{ destinations?: BachsDestination[] }>(
        ctx,
        "/v1/payouts/destinations",
        { accountId }
      ),
    ]);

    const destinations = destinationData.destinations ?? [];
    const labels = new Map(destinations.map((d) => [d.id, bankLabel(d)]));

    return {
      connected: true as const,
      balances: (balanceData.balances ?? []).map((balance) => ({
        currency: balance.currency,
        availableMinor: parseMoney(balance.available_balance) ?? 0,
        pendingMinor:
          (parseMoney(balance.pending_balance) ?? 0) +
          (parseMoney(balance.reserve_balance) ?? 0),
      })),
      banks: destinations.map((destination) => ({
        id: destination.id,
        label: bankLabel(destination),
        currency: destination.currency ?? null,
        isDefault: destination.is_default === true,
        isUsable: destination.is_usable === true,
      })),
      paidOut: sumPaidOut(payoutData.payouts),
      paidOutComplete: payoutData.complete,
      payouts: payoutData.payouts
        .slice(0, PAYOUT_HISTORY_SIZE)
        .map((payout) => {
          const created = payout.created_at
            ? Date.parse(payout.created_at)
            : Number.NaN;
          const bankId = destinationId(payout.destination);
          return {
            id: payout.id,
            amountMinor: parseMoney(payout.amount) ?? 0,
            currency: payout.currency ?? payout.source_currency ?? "USD",
            status: payout.status ?? "pending",
            createdAt: Number.isNaN(created) ? null : created,
            bank: bankId ? (labels.get(bankId) ?? null) : null,
          };
        }),
    };
  },
});
