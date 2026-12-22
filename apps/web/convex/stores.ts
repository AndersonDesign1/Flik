import { ConvexError, v } from "convex/values";
import { authComponent } from "./auth";
import { mutation, query } from "./lib/functions";
import { getPerson } from "./lib/people";
import { slugForRealm } from "./lib/realm";
import { createStoreSchema, updateStoreSchema } from "./validation";

const STORE_STATUS_VALIDATOR = v.union(v.literal("draft"), v.literal("active"));

function slugifyStoreName(input: string) {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/gu, "")
    .replace(/\s+/gu, "-")
    .replace(/-+/gu, "-")
    .replace(/^-|-$/gu, "");
}

function normalizeOptionalString(input?: string) {
  const trimmed = input?.trim();
  return trimmed || undefined;
}

function getNextUserTypeForStore(userType?: string) {
  if (userType === "seller" || userType === "both") {
    return userType;
  }
  if (userType === "buyer") {
    return "both";
  }
  return "seller";
}

export const getMyStore = query({
  args: {},
  returns: v.union(
    v.object({
      _id: v.id("stores"),
      _creationTime: v.number(),
      realm: v.optional(v.literal("demo")),
      createdAt: v.number(),
      description: v.optional(v.string()),
      name: v.string(),
      ownerId: v.string(),
      slug: v.string(),
      status: STORE_STATUS_VALIDATOR,
      updatedAt: v.number(),
      bachsAccountId: v.optional(v.string()),
      bachsPayoutsReady: v.optional(v.boolean()),
    }),
    v.null()
  ),
  handler: async (ctx) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    if (!user) {
      return null;
    }

    return await ctx.db
      .query("stores")
      .withIndex("by_owner_id", (q) => q.eq("ownerId", user._id))
      .first();
  },
});

export const getStoreBySlug = query({
  args: {
    slug: v.string(),
    search: v.optional(v.string()),
    category: v.optional(v.string()),
    tag: v.optional(v.string()),
    sort: v.optional(v.string()),
    page: v.optional(v.number()),
    pageSize: v.optional(v.number()),
  },
  returns: v.union(
    v.object({
      name: v.string(),
      slug: v.string(),
      description: v.optional(v.string()),
      ownerName: v.string(),
      productCount: v.number(),
      totalSales: v.number(),
      total: v.number(),
      page: v.number(),
      pageSize: v.number(),
      pageCount: v.number(),
      availableCategories: v.array(v.string()),
      availableTags: v.array(v.string()),
      products: v.array(
        v.object({
          _id: v.id("products"),
          slug: v.string(),
          name: v.string(),
          price: v.number(),
          compareAtPrice: v.optional(v.number()),
          coverUrl: v.optional(v.string()),
          category: v.string(),
          tags: v.array(v.string()),
          status: v.union(
            v.literal("draft"),
            v.literal("active"),
            v.literal("archived")
          ),
          sales: v.number(),
        })
      ),
    }),
    v.null()
  ),
  handler: async (ctx, args) => {
    const store = await ctx.db
      .query("stores")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug.toLowerCase()))
      .first();

    if (store?.status !== "active") {
      return null;
    }

    // The store of a deleted account is closed.
    const owner = await getPerson(ctx, store.ownerId);
    if (!owner) {
      return null;
    }
    const products = await ctx.db
      .query("products")
      .withIndex("by_user_id", (q) => q.eq("userId", store.ownerId))
      .collect();

    const normalizedSearch = args.search?.trim().toLowerCase() || undefined;
    const normalizedCategory = args.category?.trim().toLowerCase() || undefined;
    const normalizedTag = args.tag?.trim().toLowerCase() || undefined;
    const sort = args.sort ?? "featured";
    const pageSize = Math.min(Math.max(Math.floor(args.pageSize ?? 12), 1), 48);
    const page = Math.max(Math.floor(args.page ?? 1), 1);

    const activeProducts = products.filter(
      (product) => product.status === "active"
    );
    const availableCategories = [
      ...new Set(activeProducts.map((product) => product.category)),
    ]
      .filter(Boolean)
      .sort((left, right) => left.localeCompare(right));
    const availableTags = [
      ...new Set(activeProducts.flatMap((product) => product.tags ?? [])),
    ]
      .filter(Boolean)
      .sort((left, right) => left.localeCompare(right));

    const filteredProducts = activeProducts.filter((product) => {
      const matchesSearch =
        !normalizedSearch ||
        product.name.toLowerCase().includes(normalizedSearch) ||
        product.description.toLowerCase().includes(normalizedSearch) ||
        product.tags.some((tag) =>
          tag.toLowerCase().includes(normalizedSearch)
        );
      const matchesCategory =
        !normalizedCategory ||
        product.category.toLowerCase() === normalizedCategory;
      const matchesTag =
        !normalizedTag ||
        product.tags.some((tag) => tag.toLowerCase() === normalizedTag);

      return matchesSearch && matchesCategory && matchesTag;
    });

    const sortedProducts = [...filteredProducts].sort((left, right) => {
      switch (sort) {
        case "price_asc":
          return left.price - right.price;
        case "price_desc":
          return right.price - left.price;
        case "newest":
          return right.createdAt - left.createdAt;
        case "best_selling":
          return (right.sales ?? 0) - (left.sales ?? 0);
        default:
          return (
            (right.sales ?? 0) - (left.sales ?? 0) ||
            right.createdAt - left.createdAt
          );
      }
    });

    const total = sortedProducts.length;
    const pageCount = Math.max(1, Math.ceil(total / pageSize));
    const currentPage = Math.min(page, pageCount);
    const startIndex = (currentPage - 1) * pageSize;
    const paginatedProducts = sortedProducts.slice(
      startIndex,
      startIndex + pageSize
    );
    const productsWithAssets = await Promise.all(
      paginatedProducts.map(async (product) => ({
        _id: product._id,
        slug: product.slug ?? product._id,
        name: product.name,
        price: product.price,
        compareAtPrice: product.compareAtPrice,
        coverUrl: product.coverStorageId
          ? ((await ctx.storage.getUrl(product.coverStorageId)) ?? undefined)
          : undefined,
        category: product.category,
        tags: product.tags,
        sales: product.sales ?? 0,
        status: product.status,
      }))
    );

    return {
      description: store.description,
      name: store.name,
      ownerName: owner.name ?? owner.email,
      productCount: activeProducts.length,
      slug: store.slug,
      totalSales: activeProducts.reduce(
        (sum, product) => sum + (product.sales ?? 0),
        0
      ),
      total,
      page: currentPage,
      pageSize,
      pageCount,
      availableCategories,
      availableTags,
      products: productsWithAssets,
    };
  },
});

/** Saves the signed-in seller's store name and description. */
export const updateMyStore = mutation({
  args: {
    description: v.optional(v.string()),
    name: v.string(),
  },
  returns: v.object({ name: v.string(), description: v.optional(v.string()) }),
  handler: async (ctx, args) => {
    const parsed = updateStoreSchema.safeParse(args);
    if (!parsed.success) {
      throw new ConvexError({
        code: "INVALID_STORE",
        message: parsed.error.issues[0]?.message ?? "Check your store details.",
      });
    }

    const user = await authComponent.safeGetAuthUser(ctx);
    if (!user) {
      throw new ConvexError({
        code: "UNAUTHORIZED",
        message: "You must be signed in to change your store.",
      });
    }

    const store = await ctx.db
      .query("stores")
      .withIndex("by_owner_id", (q) => q.eq("ownerId", user._id))
      .first();
    if (!store) {
      throw new ConvexError({
        code: "NO_STORE",
        message: "Open a store before changing its details.",
      });
    }

    const description = parsed.data.description || undefined;
    await ctx.db.patch(store._id, {
      name: parsed.data.name,
      description,
      updatedAt: Date.now(),
    });
    return { name: parsed.data.name, description };
  },
});

export const createStore = mutation({
  args: {
    description: v.optional(v.string()),
    name: v.string(),
    slug: v.optional(v.string()),
  },
  returns: v.object({
    _id: v.id("stores"),
    name: v.string(),
    slug: v.string(),
  }),
  handler: async (ctx, args) => {
    const validated = createStoreSchema.parse(args);

    const user = await authComponent.safeGetAuthUser(ctx);
    if (!user) {
      throw new ConvexError({
        code: "UNAUTHORIZED",
        message: "You must be signed in to create a store.",
      });
    }

    if (!user.emailVerified) {
      throw new ConvexError({
        code: "EMAIL_NOT_VERIFIED",
        message: "Verify your email before creating a store.",
      });
    }

    const profile = await ctx.db
      .query("profiles")
      .withIndex("by_user_id", (q) => q.eq("userId", user._id))
      .first();

    if (!profile?.onboardingCompleted) {
      throw new ConvexError({
        code: "ONBOARDING_REQUIRED",
        message: "Complete onboarding before creating a store.",
      });
    }

    const existingStore = await ctx.db
      .query("stores")
      .withIndex("by_owner_id", (q) => q.eq("ownerId", user._id))
      .first();

    if (existingStore) {
      const userType = getNextUserTypeForStore(profile.userType);
      if (userType !== profile.userType) {
        await ctx.db.patch(profile._id, { updatedAt: Date.now(), userType });
      }
      return {
        _id: existingStore._id,
        name: existingStore.name,
        slug: existingStore.slug,
      };
    }

    const normalizedName = validated.name;
    if (!normalizedName) {
      throw new ConvexError({
        code: "INVALID_NAME",
        message: "Store name is required.",
      });
    }

    const baseSlug = slugifyStoreName(validated.slug ?? normalizedName);
    if (baseSlug.length < 3) {
      throw new ConvexError({
        code: "INVALID_SLUG",
        message: "Store slug must be at least 3 characters.",
      });
    }
    const normalizedSlug = slugForRealm(ctx.realm, baseSlug);

    const slugTaken = await ctx.db
      .query("stores")
      .withIndex("by_slug", (q) => q.eq("slug", normalizedSlug))
      .first();

    if (slugTaken) {
      throw new ConvexError({
        code: "SLUG_TAKEN",
        message: "That store URL is already taken.",
      });
    }

    const now = Date.now();
    const storeId = await ctx.db.insert("stores", {
      createdAt: now,
      description: normalizeOptionalString(validated.description),
      name: normalizedName,
      ownerId: user._id,
      slug: normalizedSlug,
      status: "active",
      updatedAt: now,
    });

    await ctx.db.patch(profile._id, {
      storeName: normalizedName,
      updatedAt: now,
      userType: getNextUserTypeForStore(profile.userType),
    });

    return {
      _id: storeId,
      name: normalizedName,
      slug: normalizedSlug,
    };
  },
});
