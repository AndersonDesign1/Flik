import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { pricesValidator } from "./lib/prices";

export default defineSchema({
  profiles: defineTable({
    /** Demo rows carry "demo"; live rows leave it out. See convex/lib/realm.ts. */
    realm: v.optional(v.literal("demo")),
    userId: v.string(),
    avatarStorageId: v.optional(v.id("_storage")),
    firstName: v.optional(v.string()),
    lastName: v.optional(v.string()),
    phone: v.optional(v.string()),
    location: v.optional(v.string()),
    userType: v.optional(
      v.union(v.literal("buyer"), v.literal("seller"), v.literal("both"))
    ),
    role: v.optional(
      v.union(v.literal("user"), v.literal("staff"), v.literal("super_admin"))
    ),
    storeName: v.optional(v.string()),
    offerTypes: v.optional(v.array(v.string())),
    onboardingCompleted: v.optional(v.boolean()),
    /** Notifications from before this time count as read. */
    notificationsSeenAt: v.optional(v.float64()),
    createdAt: v.float64(),
    updatedAt: v.float64(),
  })
    .index("by_user_id", ["userId"])
    .index("by_role", ["role"]),

  role_invites: defineTable({
    /** Demo rows carry "demo"; live rows leave it out. See convex/lib/realm.ts. */
    realm: v.optional(v.literal("demo")),
    email: v.string(),
    role: v.union(v.literal("staff"), v.literal("super_admin")),
    invitedBy: v.string(),
    createdAt: v.float64(),
    updatedAt: v.optional(v.float64()),
  }).index("by_email", ["email"]),

  stores: defineTable({
    /** Demo rows carry "demo"; live rows leave it out. See convex/lib/realm.ts. */
    realm: v.optional(v.literal("demo")),
    createdAt: v.float64(),
    description: v.optional(v.string()),
    name: v.string(),
    ownerId: v.string(),
    slug: v.string(),
    status: v.union(v.literal("draft"), v.literal("active")),
    updatedAt: v.float64(),
    /** The seller's Bachs connected account, which receives their share. */
    bachsAccountId: v.optional(v.string()),
    /** Set once Bachs confirms the seller saved a bank (payout destination). */
    bachsPayoutsReady: v.optional(v.boolean()),
    /** Set once Bachs keeps the seller's naira as naira. */
    bachsHoldsNaira: v.optional(v.boolean()),
  })
    .index("by_owner_id", ["ownerId"])
    .index("by_bachs_account_id", ["bachsAccountId"])
    .index("by_slug", ["slug"])
    .index("by_status", ["status"]),

  product_uploads: defineTable({
    /** Demo rows carry "demo"; live rows leave it out. See convex/lib/realm.ts. */
    realm: v.optional(v.literal("demo")),
    userId: v.string(),
    storageId: v.id("_storage"),
    fileName: v.string(),
    fileSize: v.float64(),
    mimeType: v.optional(v.string()),
    createdAt: v.float64(),
    updatedAt: v.float64(),
  })
    .index("by_user_id", ["userId"])
    .index("by_storage_id", ["storageId"])
    .index("by_user_id_storage_id", ["userId", "storageId"]),
  products: defineTable({
    /** Demo rows carry "demo"; live rows leave it out. See convex/lib/realm.ts. */
    realm: v.optional(v.literal("demo")),
    userId: v.string(),
    slug: v.optional(v.string()),
    name: v.string(),
    description: v.string(),
    category: v.string(),
    tags: v.array(v.string()),
    /** In dollars. 0 is free, in every currency. */
    price: v.float64(),
    /** In naira. Without one, a paid product isn't sold in naira. */
    priceNgn: v.optional(v.float64()),
    /** The same for every other currency. */
    prices: v.optional(pricesValidator),
    /** In dollars. */
    compareAtPrice: v.optional(v.float64()),
    allowCustomPrice: v.boolean(),
    status: v.union(
      v.literal("draft"),
      v.literal("active"),
      v.literal("archived")
    ),
    coverStorageId: v.optional(v.id("_storage")),
    galleryImages: v.optional(
      v.array(
        v.object({
          storageId: v.id("_storage"),
          fileName: v.string(),
          fileSize: v.float64(),
          mimeType: v.optional(v.string()),
        })
      )
    ),
    files: v.array(
      v.object({
        storageId: v.id("_storage"),
        fileName: v.string(),
        fileSize: v.float64(),
        mimeType: v.optional(v.string()),
      })
    ),
    sales: v.optional(v.float64()),
    createdAt: v.float64(),
    updatedAt: v.float64(),
  })
    .index("by_user_id", ["userId"])
    .index("by_user_id_status", ["userId", "status"])
    .index("by_slug", ["slug"])
    .index("by_user_id_slug", ["userId", "slug"]),

  /** One checkout. Flik takes the buyer's payment and Bachs sends the seller their share. */
  orders: defineTable({
    /** Demo rows carry "demo"; live rows leave it out. See convex/lib/realm.ts. */
    realm: v.optional(v.literal("demo")),
    buyerId: v.string(),
    sellerId: v.string(),
    storeId: v.id("stores"),
    items: v.array(
      v.object({
        productId: v.id("products"),
        name: v.string(),
        price: v.float64(),
      })
    ),
    currency: v.string(),
    /** Amounts in minor units (cents, kobo) so sums never drift. */
    amountMinor: v.float64(),
    platformFeeMinor: v.float64(),
    /** The percentage part of the fee, as a fraction: 0.1 is 10%. */
    feeRate: v.float64(),
    status: v.union(
      v.literal("pending"),
      v.literal("paid"),
      v.literal("failed"),
      v.literal("cancelled")
    ),
    bachsCheckoutId: v.optional(v.string()),
    /** Hosted checkout page, so a second tab can reuse an open checkout. */
    bachsCheckoutUrl: v.optional(v.string()),
    bachsChargeId: v.optional(v.string()),
    createdAt: v.float64(),
    updatedAt: v.float64(),
    paidAt: v.optional(v.float64()),
  })
    .index("by_buyer_id", ["buyerId"])
    .index("by_seller_id", ["sellerId"])
    /** A seller's paid orders, newest payment first, for the dashboard. */
    .index("by_seller_id_status_paid_at", ["sellerId", "status", "paidAt"])
    /** The same in one currency, for the store's fee level in it. */
    .index("by_seller_id_status_currency_paid_at", [
      "sellerId",
      "status",
      "currency",
      "paidAt",
    ])
    .index("by_buyer_id_status_paid_at", ["buyerId", "status", "paidAt"])
    .index("by_bachs_checkout_id", ["bachsCheckoutId"]),

  /** What a buyer owns. A paid order adds one row per product. */
  purchases: defineTable({
    /** Demo rows carry "demo"; live rows leave it out. See convex/lib/realm.ts. */
    realm: v.optional(v.literal("demo")),
    buyerId: v.string(),
    productId: v.id("products"),
    orderId: v.id("orders"),
    createdAt: v.float64(),
  })
    .index("by_buyer_id", ["buyerId"])
    .index("by_buyer_id_product_id", ["buyerId", "productId"])
    .index("by_product_id", ["productId"]),

  /** What sellers send from the Feedback page, for the team to read. */
  feedback: defineTable({
    /** Demo rows carry "demo"; live rows leave it out. See convex/lib/realm.ts. */
    realm: v.optional(v.literal("demo")),
    userId: v.string(),
    type: v.union(
      v.literal("bug"),
      v.literal("feature"),
      v.literal("improvement"),
      v.literal("other")
    ),
    subject: v.string(),
    message: v.string(),
    createdAt: v.float64(),
  })
    .index("by_created_at", ["createdAt"])
    .index("by_user_id_created_at", ["userId", "createdAt"]),

  /**
   * Someone in a store right now: one row per visit and store, touched on
   * every beat. Kept apart from `store_visits` so beats don't recount the day.
   */
  store_presence: defineTable({
    /** Demo rows carry "demo"; live rows leave it out. See convex/lib/realm.ts. */
    realm: v.optional(v.literal("demo")),
    storeId: v.id("stores"),
    /** Random, made in the browser and forgotten after half an hour away. */
    visitId: v.string(),
    stage: v.union(
      v.literal("looking"),
      v.literal("cart"),
      v.literal("checkout")
    ),
    /** The product on their screen, if they're on a product page. */
    productId: v.optional(v.id("products")),
    /** This store's products in their cart. */
    cart: v.array(v.id("products")),
    startedAt: v.float64(),
    seenAt: v.float64(),
  })
    .index("by_store_id_seen_at", ["storeId", "seenAt"])
    .index("by_visit_id_store_id", ["visitId", "storeId"])
    .index("by_seen_at", ["seenAt"]),

  /** One visit to one store, and how far it got. Kept for two days. */
  store_visits: defineTable({
    /** Demo rows carry "demo"; live rows leave it out. See convex/lib/realm.ts. */
    realm: v.optional(v.literal("demo")),
    storeId: v.id("stores"),
    visitId: v.string(),
    /** The site they came from, "flik" or "direct". */
    source: v.string(),
    startedAt: v.float64(),
    cartAt: v.optional(v.float64()),
    checkoutAt: v.optional(v.float64()),
  })
    .index("by_store_id_started_at", ["storeId", "startedAt"])
    .index("by_visit_id_store_id", ["visitId", "storeId"])
    .index("by_started_at", ["startedAt"]),

  /** How often something may happen, for convex-helpers' rate limiter. */
  rateLimits: defineTable({
    /** Demo rows carry "demo"; live rows leave it out. See convex/lib/realm.ts. */
    realm: v.optional(v.literal("demo")),
    name: v.string(),
    key: v.optional(v.string()),
    value: v.number(),
    ts: v.number(),
  }).index("name", ["name", "key"]),

  /**
   * The made-up buyers and sellers behind demo orders. They are not accounts,
   * so nobody can sign in as them, and live lookups never see them.
   */
  demo_people: defineTable({
    /** Demo rows carry "demo"; live rows leave it out. See convex/lib/realm.ts. */
    realm: v.optional(v.literal("demo")),
    personId: v.string(),
    name: v.string(),
    email: v.string(),
    createdAt: v.float64(),
  }).index("by_person_id", ["personId"]),

  /** The seed's cover images, kept so a reset reuses them, not stores more. */
  demo_covers: defineTable({
    /** Demo rows carry "demo"; live rows leave it out. See convex/lib/realm.ts. */
    realm: v.optional(v.literal("demo")),
    index: v.number(),
    storageId: v.id("_storage"),
  }).index("by_index", ["index"]),

  /** Bachs delivers webhooks at least once, so each event id is handled once. */
  bachs_events: defineTable({
    /** Demo rows carry "demo"; live rows leave it out. See convex/lib/realm.ts. */
    realm: v.optional(v.literal("demo")),
    eventId: v.string(),
    type: v.string(),
    receivedAt: v.float64(),
  }).index("by_event_id", ["eventId"]),
});
