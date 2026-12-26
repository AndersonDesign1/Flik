import { paginationOptsValidator } from "convex/server";
import { v } from "convex/values";
import { categoryName } from "../src/lib/catalog";
import type { Id } from "./_generated/dataModel";
import { authComponent } from "./auth";
import type { MutationCtx } from "./lib/functions";
import { mutation, query } from "./lib/functions";
import { getPerson } from "./lib/people";
import { pricesProblem, pricesValidator } from "./lib/prices";
import { slugForRealm } from "./lib/realm";

const MAX_FILE_COUNT = 20;
const MAX_GALLERY_IMAGE_COUNT = 8;

const productFileValidator = v.object({
  storageId: v.id("_storage"),
  fileName: v.string(),
  fileSize: v.number(),
  mimeType: v.optional(v.string()),
});

const productImageValidator = v.object({
  storageId: v.id("_storage"),
  fileName: v.string(),
  fileSize: v.number(),
  mimeType: v.optional(v.string()),
});

function slugifyProductName(input: string) {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/gu, "")
    .replace(/\s+/gu, "-")
    .replace(/-+/gu, "-")
    .replace(/^-|-$/gu, "");
}

function normalizeCategoryValue(input: string) {
  return input.trim().toLowerCase();
}

/** The categories buyers browse; matches CATALOG_CATEGORIES in src/lib/catalog.ts. */
const CATALOG_KINDS = new Set([
  "templates",
  "courses",
  "ebooks",
  "software",
  "design",
  "other",
]);

/** The catalogue category a stored value falls under; anything unknown is "other". */
function catalogCategory(input: string) {
  const category = normalizeCategoryValue(input);
  return CATALOG_KINDS.has(category) ? category : "other";
}

async function ensureUniqueProductSlug(
  ctx: MutationCtx,
  desiredSlug: string,
  excludeProductId?: Id<"products">
) {
  const baseSlug = slugifyProductName(desiredSlug);
  if (baseSlug.length < 3) {
    throw new Error("Product slug must be at least 3 characters");
  }
  const normalizedBaseSlug = slugForRealm(ctx.realm, baseSlug);

  const existingProduct = await ctx.db
    .query("products")
    .withIndex("by_slug", (q) => q.eq("slug", normalizedBaseSlug))
    .first();

  if (!existingProduct || existingProduct._id === excludeProductId) {
    return normalizedBaseSlug;
  }

  throw new Error("That product URL is already taken");
}

function getStorageIdsFromProduct(product: {
  coverStorageId?: string;
  galleryImages?: Array<{ storageId: string }>;
  files: Array<{ storageId: string }>;
}) {
  const fileStorageIds = product.files.map((file) => file.storageId);
  const galleryStorageIds =
    product.galleryImages?.map((image) => image.storageId) ?? [];
  return product.coverStorageId
    ? [product.coverStorageId, ...galleryStorageIds, ...fileStorageIds]
    : [...galleryStorageIds, ...fileStorageIds];
}

async function getOwnedProductOrThrow(
  ctx: MutationCtx,
  userId: string,
  productId: Id<"products">
) {
  const product = await ctx.db.get(productId);
  if (!product || product.userId !== userId) {
    throw new Error("Product not found");
  }

  return product;
}

async function assertSellerWorkspaceAccess(ctx: MutationCtx, userId: string) {
  const profile = await ctx.db
    .query("profiles")
    .withIndex("by_user_id", (q) => q.eq("userId", userId))
    .first();

  if (!(profile?.userType === "seller" || profile?.userType === "both")) {
    throw new Error("Seller workspace required");
  }
}

export const generateProductUploadUrl = mutation({
  args: {},
  returns: v.string(),
  handler: async (ctx) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    if (!user) {
      throw new Error("Not authenticated");
    }
    await assertSellerWorkspaceAccess(ctx, user._id);

    return await ctx.storage.generateUploadUrl();
  },
});

export const registerUploadedFile = mutation({
  args: {
    storageId: v.id("_storage"),
    fileName: v.string(),
    fileSize: v.number(),
    mimeType: v.optional(v.string()),
  },
  returns: v.id("product_uploads"),
  handler: async (ctx, args) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    if (!user) {
      throw new Error("Not authenticated");
    }
    await assertSellerWorkspaceAccess(ctx, user._id);

    const existingRegistration = await ctx.db
      .query("product_uploads")
      .withIndex("by_user_id_storage_id", (q) =>
        q.eq("userId", user._id).eq("storageId", args.storageId)
      )
      .first();

    if (existingRegistration) {
      await ctx.db.patch(existingRegistration._id, {
        fileName: args.fileName,
        fileSize: args.fileSize,
        mimeType: args.mimeType,
        updatedAt: Date.now(),
      });
      return existingRegistration._id;
    }

    return await ctx.db.insert("product_uploads", {
      userId: user._id,
      storageId: args.storageId,
      fileName: args.fileName,
      fileSize: args.fileSize,
      mimeType: args.mimeType,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
  },
});

export const deleteUploadedFile = mutation({
  args: {
    storageId: v.id("_storage"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    if (!user) {
      throw new Error("Not authenticated");
    }
    await assertSellerWorkspaceAccess(ctx, user._id);

    const uploadRegistration = await ctx.db
      .query("product_uploads")
      .withIndex("by_user_id_storage_id", (q) =>
        q.eq("userId", user._id).eq("storageId", args.storageId)
      )
      .first();

    if (!uploadRegistration) {
      throw new Error("Only pending uploads can be deleted directly");
    }

    await ctx.db.delete(uploadRegistration._id);

    await ctx.storage.delete(args.storageId);
    return null;
  },
});

export const createProduct = mutation({
  args: {
    name: v.string(),
    slug: v.optional(v.string()),
    description: v.string(),
    category: v.string(),
    tags: v.array(v.string()),
    price: v.number(),
    priceNgn: v.optional(v.number()),
    prices: v.optional(pricesValidator),
    compareAtPrice: v.optional(v.number()),
    allowCustomPrice: v.boolean(),
    status: v.union(v.literal("draft"), v.literal("active")),
    coverStorageId: v.optional(v.id("_storage")),
    galleryImages: v.array(productImageValidator),
    files: v.array(productFileValidator),
  },
  returns: v.id("products"),
  handler: async (ctx, args) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    if (!user) {
      throw new Error("Not authenticated");
    }
    await assertSellerWorkspaceAccess(ctx, user._id);

    const name = args.name.trim();
    if (!name) {
      throw new Error("Product name is required");
    }

    const description = args.description.trim();
    if (args.status === "active" && !description) {
      throw new Error("Description is required to publish");
    }

    const problem = pricesProblem(args);
    if (problem) {
      throw new Error(problem);
    }

    if (
      args.compareAtPrice !== undefined &&
      args.compareAtPrice > 0 &&
      args.compareAtPrice < args.price
    ) {
      throw new Error(
        "Compare-at price must be greater than or equal to price"
      );
    }

    if (args.files.length > MAX_FILE_COUNT) {
      throw new Error(`Maximum ${MAX_FILE_COUNT} product files allowed`);
    }

    if (args.galleryImages.length > MAX_GALLERY_IMAGE_COUNT) {
      throw new Error(
        `Maximum ${MAX_GALLERY_IMAGE_COUNT} gallery images allowed`
      );
    }

    const requiredStorageIds = [
      ...(args.coverStorageId ? [args.coverStorageId] : []),
      ...args.galleryImages.map((image) => image.storageId),
      ...args.files.map((file) => file.storageId),
    ];

    const uploadRegistrations = requiredStorageIds.length
      ? await Promise.all(
          requiredStorageIds.map((storageId) =>
            ctx.db
              .query("product_uploads")
              .withIndex("by_user_id_storage_id", (q) =>
                q.eq("userId", user._id).eq("storageId", storageId)
              )
              .first()
          )
        )
      : [];

    if (uploadRegistrations.some((registration) => !registration)) {
      throw new Error("One or more files are not owned by the current user");
    }

    const resolvedSlug = await ensureUniqueProductSlug(ctx, args.slug ?? name);
    const now = Date.now();

    const productId = await ctx.db.insert("products", {
      userId: user._id,
      slug: resolvedSlug,
      name,
      description,
      category: normalizeCategoryValue(args.category),
      tags: args.tags,
      price: args.price,
      priceNgn: args.priceNgn,
      prices: args.prices,
      compareAtPrice: args.compareAtPrice,
      allowCustomPrice: args.allowCustomPrice,
      status: args.status,
      coverStorageId: args.coverStorageId,
      galleryImages: args.galleryImages,
      files: args.files,
      sales: 0,
      createdAt: now,
      updatedAt: now,
    });

    await Promise.all(
      uploadRegistrations
        .filter((registration) => registration !== null)
        .map((registration) => ctx.db.delete(registration._id))
    );

    return productId;
  },
});

export const listMyProducts = query({
  args: {
    paginationOpts: paginationOptsValidator,
  },
  handler: async (ctx, args) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    if (!user) {
      return {
        page: [],
        isDone: true,
        continueCursor: args.paginationOpts.cursor,
        splitCursor: null,
        pageStatus: null,
      };
    }

    const store = await ctx.db
      .query("stores")
      .withIndex("by_owner_id", (q) => q.eq("ownerId", user._id))
      .first();

    const paginatedProducts = await ctx.db
      .query("products")
      .withIndex("by_user_id", (q) => q.eq("userId", user._id))
      .order("desc")
      .paginate(args.paginationOpts);

    const page = await Promise.all(
      paginatedProducts.page.map(async (product) => ({
        _id: product._id,
        slug: product.slug ?? product._id,
        name: product.name,
        category: product.category,
        status: product.status,
        price: product.price,
        priceNgn: product.priceNgn,
        prices: product.prices,
        inventory: product.files.length,
        sales: product.sales ?? 0,
        coverUrl: product.coverStorageId
          ? ((await ctx.storage.getUrl(product.coverStorageId)) ?? undefined)
          : undefined,
        storeName: store?.name ?? undefined,
        storeSlug: store?.slug ?? undefined,
      }))
    );

    return {
      ...paginatedProducts,
      page,
    };
  },
});

export const getMyProductForEdit = query({
  args: {
    slugOrId: v.string(),
  },
  returns: v.union(
    v.object({
      _id: v.id("products"),
      slug: v.string(),
      name: v.string(),
      description: v.string(),
      category: v.string(),
      tags: v.array(v.string()),
      price: v.number(),
      priceNgn: v.optional(v.number()),
      prices: v.optional(pricesValidator),
      compareAtPrice: v.optional(v.number()),
      allowCustomPrice: v.boolean(),
      status: v.union(v.literal("draft"), v.literal("active")),
      coverStorageId: v.optional(v.id("_storage")),
      coverUrl: v.optional(v.string()),
      galleryImages: v.array(
        v.object({
          storageId: v.id("_storage"),
          fileName: v.string(),
          fileSize: v.number(),
          mimeType: v.optional(v.string()),
          url: v.optional(v.string()),
        })
      ),
      files: v.array(productFileValidator),
    }),
    v.null()
  ),
  handler: async (ctx, args) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    if (!user) {
      return null;
    }

    const normalizedSlugOrId = args.slugOrId.trim().toLowerCase();
    const productId = ctx.db.normalizeId("products", args.slugOrId);
    const productById = productId ? await ctx.db.get(productId) : null;
    const product =
      (productById && productById.userId === user._id ? productById : null) ??
      (await ctx.db
        .query("products")
        .withIndex("by_user_id_slug", (q) =>
          q.eq("userId", user._id).eq("slug", normalizedSlugOrId)
        )
        .first());

    if (!product) {
      return null;
    }

    if (product.status === "archived") {
      return null;
    }

    const coverUrl = product.coverStorageId
      ? await ctx.storage.getUrl(product.coverStorageId)
      : undefined;
    const galleryImages = await Promise.all(
      (product.galleryImages ?? []).map(async (image) => ({
        storageId: image.storageId,
        fileName: image.fileName,
        fileSize: image.fileSize,
        mimeType: image.mimeType,
        url: (await ctx.storage.getUrl(image.storageId)) ?? undefined,
      }))
    );

    return {
      _id: product._id,
      slug: product.slug ?? product._id,
      name: product.name,
      description: product.description,
      category: product.category,
      tags: product.tags,
      price: product.price,
      priceNgn: product.priceNgn,
      prices: product.prices,
      compareAtPrice: product.compareAtPrice,
      allowCustomPrice: product.allowCustomPrice,
      status: product.status,
      coverStorageId: product.coverStorageId,
      coverUrl: coverUrl ?? undefined,
      galleryImages,
      files: product.files,
    };
  },
});

export const getPublicProductBySlug = query({
  args: {
    slugOrId: v.string(),
  },
  returns: v.union(
    v.object({
      _id: v.id("products"),
      slug: v.string(),
      name: v.string(),
      description: v.string(),
      category: v.string(),
      tags: v.array(v.string()),
      price: v.number(),
      priceNgn: v.optional(v.number()),
      prices: v.optional(pricesValidator),
      compareAtPrice: v.optional(v.number()),
      allowCustomPrice: v.boolean(),
      coverUrl: v.optional(v.string()),
      galleryImages: v.array(
        v.object({
          fileName: v.string(),
          fileSize: v.number(),
          mimeType: v.optional(v.string()),
          url: v.optional(v.string()),
        })
      ),
      sales: v.number(),
      inventoryCount: v.number(),
      files: v.array(
        v.object({
          fileName: v.string(),
          fileSize: v.number(),
          mimeType: v.optional(v.string()),
        })
      ),
      sellerName: v.string(),
      storeName: v.optional(v.string()),
      storeSlug: v.optional(v.string()),
    }),
    v.null()
  ),
  handler: async (ctx, args) => {
    const normalizedSlugOrId = args.slugOrId.trim().toLowerCase();
    const productId = ctx.db.normalizeId("products", args.slugOrId);
    const product =
      (productId ? await ctx.db.get(productId) : null) ??
      (await ctx.db
        .query("products")
        .withIndex("by_slug", (q) => q.eq("slug", normalizedSlugOrId))
        .first());

    if (product?.status !== "active") {
      return null;
    }

    const [coverUrl, galleryImages, owner, store] = await Promise.all([
      product.coverStorageId
        ? ctx.storage.getUrl(product.coverStorageId)
        : Promise.resolve(null),
      Promise.all(
        (product.galleryImages ?? []).map(async (image) => ({
          fileName: image.fileName,
          fileSize: image.fileSize,
          mimeType: image.mimeType,
          url: (await ctx.storage.getUrl(image.storageId)) ?? undefined,
        }))
      ),
      getPerson(ctx, product.userId),
      ctx.db
        .query("stores")
        .withIndex("by_owner_id", (q) => q.eq("ownerId", product.userId))
        .first(),
    ]);

    const activeStore = store?.status === "active" ? store : null;
    const sellerName =
      activeStore?.name ?? owner?.name ?? owner?.email ?? "Store owner";

    return {
      _id: product._id,
      slug: product.slug ?? product._id,
      name: product.name,
      description: product.description,
      category: product.category,
      tags: product.tags,
      price: product.price,
      priceNgn: product.priceNgn,
      prices: product.prices,
      compareAtPrice: product.compareAtPrice,
      allowCustomPrice: product.allowCustomPrice,
      coverUrl: coverUrl ?? undefined,
      galleryImages,
      sales: product.sales ?? 0,
      inventoryCount: product.files.length,
      files: product.files.map((file) => ({
        fileName: file.fileName,
        fileSize: file.fileSize,
        mimeType: file.mimeType,
      })),
      sellerName,
      storeName: activeStore?.name,
      storeSlug: activeStore?.slug,
    };
  },
});

export const updateProduct = mutation({
  args: {
    productId: v.id("products"),
    name: v.string(),
    slug: v.optional(v.string()),
    description: v.string(),
    category: v.string(),
    tags: v.array(v.string()),
    price: v.number(),
    /** null takes it off. Left out, it stays: an older tab doesn't send it. */
    priceNgn: v.optional(v.union(v.number(), v.null())),
    /** The whole set, so {} takes them all off. Left out, they stay. */
    prices: v.optional(pricesValidator),
    compareAtPrice: v.optional(v.number()),
    allowCustomPrice: v.boolean(),
    status: v.union(v.literal("draft"), v.literal("active")),
    coverStorageId: v.optional(v.id("_storage")),
    galleryImages: v.array(productImageValidator),
    files: v.array(productFileValidator),
  },
  returns: v.id("products"),
  handler: async (ctx, args) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    if (!user) {
      throw new Error("Not authenticated");
    }
    await assertSellerWorkspaceAccess(ctx, user._id);

    const currentProduct = await getOwnedProductOrThrow(
      ctx,
      user._id,
      args.productId
    );

    const name = args.name.trim();
    if (!name) {
      throw new Error("Product name is required");
    }

    const description = args.description.trim();
    const resolvedSlug = await ensureUniqueProductSlug(
      ctx,
      args.slug ?? name,
      args.productId
    );
    if (args.status === "active" && !description) {
      throw new Error("Description is required to publish");
    }

    const problem = pricesProblem({
      price: args.price,
      priceNgn: args.priceNgn ?? undefined,
      prices: args.prices,
    });
    if (problem) {
      throw new Error(problem);
    }

    if (
      args.compareAtPrice !== undefined &&
      args.compareAtPrice > 0 &&
      args.compareAtPrice < args.price
    ) {
      throw new Error(
        "Compare-at price must be greater than or equal to price"
      );
    }

    if (args.files.length > MAX_FILE_COUNT) {
      throw new Error(`Maximum ${MAX_FILE_COUNT} product files allowed`);
    }

    if (args.galleryImages.length > MAX_GALLERY_IMAGE_COUNT) {
      throw new Error(
        `Maximum ${MAX_GALLERY_IMAGE_COUNT} gallery images allowed`
      );
    }

    const nextStorageIds = new Set<string>([
      ...(args.coverStorageId ? [args.coverStorageId] : []),
      ...args.galleryImages.map((image) => image.storageId),
      ...args.files.map((file) => file.storageId),
    ]);

    const existingStorageIds = new Set(
      getStorageIdsFromProduct(currentProduct)
    );

    const newlyAddedStorageIds = [...nextStorageIds].filter(
      (storageId) => !existingStorageIds.has(storageId)
    );

    const newRegistrations = newlyAddedStorageIds.length
      ? await Promise.all(
          newlyAddedStorageIds.map((storageId) =>
            ctx.db
              .query("product_uploads")
              .withIndex("by_user_id_storage_id", (q) =>
                q
                  .eq("userId", user._id)
                  .eq("storageId", storageId as Id<"_storage">)
              )
              .first()
          )
        )
      : [];

    if (newRegistrations.some((registration) => !registration)) {
      throw new Error("One or more files are not owned by the current user");
    }

    const removedStorageIds = [...existingStorageIds].filter(
      (storageId) => !nextStorageIds.has(storageId)
    );

    const wantedNgn =
      args.priceNgn === undefined ? currentProduct.priceNgn : args.priceNgn;
    const isPaid = args.price > 0;
    const priceNgn = isPaid ? (wantedNgn ?? undefined) : undefined;
    const prices = isPaid ? (args.prices ?? currentProduct.prices) : undefined;

    await ctx.db.patch(args.productId, {
      slug: resolvedSlug,
      name,
      description,
      category: normalizeCategoryValue(args.category),
      tags: args.tags,
      price: args.price,
      priceNgn,
      prices,
      compareAtPrice: args.compareAtPrice,
      allowCustomPrice: args.allowCustomPrice,
      status: args.status,
      coverStorageId: args.coverStorageId,
      galleryImages: args.galleryImages,
      files: args.files,
      updatedAt: Date.now(),
    });

    await Promise.all(
      newRegistrations
        .filter((registration) => registration !== null)
        .map((registration) => ctx.db.delete(registration._id))
    );

    await Promise.all(
      removedStorageIds.map(async (storageId) => {
        await ctx.storage.delete(storageId as Id<"_storage">);
      })
    );

    return args.productId;
  },
});

export const deleteProduct = mutation({
  args: {
    productId: v.id("products"),
  },
  returns: v.union(v.literal("deleted"), v.literal("archived")),
  handler: async (ctx, args) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    if (!user) {
      throw new Error("Not authenticated");
    }
    await assertSellerWorkspaceAccess(ctx, user._id);

    const product = await getOwnedProductOrThrow(ctx, user._id, args.productId);

    // Buyers keep what they paid for: a sold product is archived (off the
    // store, still in their library with its files), never deleted. So is
    // one in any checkout that can still be paid: a pending order, or a
    // cancelled one whose Bachs page a buyer can still complete late.
    const sold = await ctx.db
      .query("purchases")
      .withIndex("by_product_id", (q) => q.eq("productId", product._id))
      .first();
    const inCheckout =
      sold === null &&
      (
        await ctx.db
          .query("orders")
          .withIndex("by_seller_id", (q) => q.eq("sellerId", product.userId))
          .filter((q) => q.neq(q.field("status"), "failed"))
          .collect()
      ).some((order) =>
        order.items.some((item) => item.productId === product._id)
      );
    if (sold || inCheckout) {
      await ctx.db.patch(product._id, {
        status: "archived",
        updatedAt: Date.now(),
      });
      return "archived" as const;
    }

    const storageIds = getStorageIdsFromProduct(product);
    await ctx.db.delete(args.productId);

    await Promise.all(
      storageIds.map(async (storageId) => {
        await ctx.storage.delete(storageId as Id<"_storage">);
      })
    );

    return "deleted" as const;
  },
});

/** Products shown on a category page at most, best sellers first. */
const CATALOG_LIMIT = 48;

/** Longest search text that is matched; anything past it is ignored. */
const CATALOG_SEARCH_LIMIT = 100;
const WHITESPACE_RUN = /\s+/u;

/** Whether every word searched for appears somewhere in what a buyer can see. */
function matchesSearch(search: string, fields: string[]) {
  const text = fields.join(" ").toLowerCase();
  return search
    .slice(0, CATALOG_SEARCH_LIMIT)
    .toLowerCase()
    .split(WHITESPACE_RUN)
    .every((word) => text.includes(word));
}

const catalogProductValidator = v.object({
  _id: v.id("products"),
  category: v.string(),
  compareAtPrice: v.optional(v.number()),
  coverUrl: v.optional(v.string()),
  name: v.string(),
  price: v.number(),
  priceNgn: v.optional(v.number()),
  prices: v.optional(pricesValidator),
  sales: v.number(),
  slug: v.string(),
  storeName: v.string(),
});

/**
 * What buyers can browse: published products from open stores, with how
 * many there are in each category. Pass a category to list only that one,
 * and search text to match product names, store names, tags and categories.
 * The counts always cover the whole catalogue.
 */
export const listCatalog = query({
  args: {
    category: v.optional(v.string()),
    search: v.optional(v.string()),
  },
  returns: v.object({
    counts: v.record(v.string(), v.number()),
    products: v.array(catalogProductValidator),
  }),
  handler: async (ctx, args) => {
    const stores = await ctx.db
      .query("stores")
      .withIndex("by_status", (q) => q.eq("status", "active"))
      .collect();
    const perStore = await Promise.all(
      stores.map(async (store) => ({
        products: await ctx.db
          .query("products")
          .withIndex("by_user_id_status", (q) =>
            q.eq("userId", store.ownerId).eq("status", "active")
          )
          .collect(),
        store,
      }))
    );

    const counts: Record<string, number> = {};
    const wanted = args.category ? catalogCategory(args.category) : undefined;
    const matches = perStore.flatMap(({ products: listed, store }) =>
      listed.flatMap((product) => {
        const category = catalogCategory(product.category);
        counts[category] = (counts[category] ?? 0) + 1;
        const hidden =
          (wanted !== undefined && category !== wanted) ||
          !matchesSearch(args.search ?? "", [
            product.name,
            store.name,
            category,
            categoryName(category),
            ...product.tags,
          ]);
        return hidden ? [] : [{ product, store }];
      })
    );

    const top = matches
      .sort(
        (left, right) =>
          (right.product.sales ?? 0) - (left.product.sales ?? 0) ||
          right.product.createdAt - left.product.createdAt
      )
      .slice(0, CATALOG_LIMIT);

    const products = await Promise.all(
      top.map(async ({ product, store }) => ({
        _id: product._id,
        category: catalogCategory(product.category),
        compareAtPrice: product.compareAtPrice,
        coverUrl: product.coverStorageId
          ? ((await ctx.storage.getUrl(product.coverStorageId)) ?? undefined)
          : undefined,
        name: product.name,
        price: product.price,
        priceNgn: product.priceNgn,
        prices: product.prices,
        sales: product.sales ?? 0,
        slug: product.slug ?? product._id,
        storeName: store.name,
      }))
    );

    return { counts, products };
  },
});
