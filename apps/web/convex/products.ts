import { paginationOptsValidator } from "convex/server";
import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { authComponent } from "./auth";
import type { MutationCtx, QueryCtx } from "./lib/functions";
import { mutation, query } from "./lib/functions";
import { getPerson } from "./lib/people";
import { slugForRealm } from "./lib/realm";
import {
  assertUnclaimedUpload,
  deleteProductFile,
  findPendingUpload,
} from "./lib/uploads";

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

function refuse(code: string, message: string): never {
  throw new ConvexError({ code, message });
}

/**
 * Prices are whole cents, and either free or more than one cent: Flik's fee is
 * at least a cent and has to be less than the sale.
 */
function assertPrices(price: number, compareAtPrice: number | undefined) {
  const cents = price * 100;
  if (
    !Number.isFinite(price) ||
    price < 0 ||
    Math.abs(cents - Math.round(cents)) > 1e-6
  ) {
    refuse(
      "INVALID_PRICE",
      "The price needs to be a number, like 12 or 12.50."
    );
  }
  if (Math.round(cents) === 1) {
    refuse(
      "INVALID_PRICE",
      "The lowest price is $0.02. Enter 0 to give it away for free."
    );
  }
  if (compareAtPrice === undefined) {
    return;
  }
  if (!Number.isFinite(compareAtPrice)) {
    refuse(
      "INVALID_PRICE",
      "The “was” price needs to be a number, like 20 or 19.99."
    );
  }
  if (compareAtPrice > 0 && compareAtPrice < price) {
    refuse("INVALID_PRICE", "The “was” price needs to be at least the price.");
  }
}

/** A published product is sold by a store, so there has to be one. */
async function assertCanPublish(ctx: MutationCtx, userId: string) {
  const store = await ctx.db
    .query("stores")
    .withIndex("by_owner_id", (q) => q.eq("ownerId", userId))
    .first();
  if (store?.status !== "active") {
    refuse(
      "NO_STORE",
      "Open your store before you publish. You can save this as a draft for now."
    );
  }
}

/**
 * Whether anyone has bought this, or still could from a checkout they opened:
 * a pending order, or a cancelled one whose Bachs page can be paid late.
 */
async function hasBuyers(ctx: MutationCtx, product: Doc<"products">) {
  const sold = await ctx.db
    .query("purchases")
    .withIndex("by_product_id", (q) => q.eq("productId", product._id))
    .first();
  if (sold) {
    return true;
  }
  const orders = await ctx.db
    .query("orders")
    .withIndex("by_seller_id", (q) => q.eq("sellerId", product.userId))
    .filter((q) => q.neq(q.field("status"), "failed"))
    .collect();
  return orders.some((order) =>
    order.items.some((item) => item.productId === product._id)
  );
}

function getStorageIdsFromProduct(product: {
  coverStorageId?: Id<"_storage">;
  galleryImages?: Array<{ storageId: Id<"_storage"> }>;
  files: Array<{ storageId: Id<"_storage"> }>;
}): Id<"_storage">[] {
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

  if (profile?.userType === "seller" || profile?.userType === "both") {
    return;
  }
  // Whoever owns a store can run it, whatever their profile says.
  const store = await ctx.db
    .query("stores")
    .withIndex("by_owner_id", (q) => q.eq("ownerId", userId))
    .first();
  if (!store) {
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

    const pending = await findPendingUpload(ctx, user._id, args.storageId);
    if (pending) {
      await ctx.db.patch(pending._id, {
        fileName: args.fileName,
        fileSize: args.fileSize,
        mimeType: args.mimeType,
        updatedAt: Date.now(),
      });
      return pending._id;
    }

    await assertUnclaimedUpload(ctx, args.storageId);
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

    const pending = await findPendingUpload(ctx, user._id, args.storageId);
    if (!pending) {
      throw new Error("Only pending uploads can be deleted directly");
    }

    await deleteProductFile(ctx, args.storageId);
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

    if (args.status === "active") {
      await assertCanPublish(ctx, user._id);
    }

    assertPrices(args.price, args.compareAtPrice);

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
            findPendingUpload(ctx, user._id, storageId)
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
        .map((registration) =>
          ctx.db.patch(registration._id, { attachedAt: now })
        )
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
      /** Send it back with a save, so an old form can't undo newer changes. */
      updatedAt: v.number(),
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
      compareAtPrice: product.compareAtPrice,
      allowCustomPrice: product.allowCustomPrice,
      status: product.status,
      coverStorageId: product.coverStorageId,
      coverUrl: coverUrl ?? undefined,
      galleryImages,
      files: product.files,
      updatedAt: product.updatedAt,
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

    // Nobody can buy from a closed store or a deleted seller.
    if (!owner || store?.status !== "active") {
      return null;
    }

    return {
      _id: product._id,
      slug: product.slug ?? product._id,
      name: product.name,
      description: product.description,
      category: product.category,
      tags: product.tags,
      price: product.price,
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
      sellerName: store.name,
      storeName: store.name,
      storeSlug: store.slug,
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
    compareAtPrice: v.optional(v.number()),
    allowCustomPrice: v.boolean(),
    status: v.union(v.literal("draft"), v.literal("active")),
    coverStorageId: v.optional(v.id("_storage")),
    galleryImages: v.array(productImageValidator),
    files: v.array(productFileValidator),
    /** The product's `updatedAt` when the form was opened. */
    expectedUpdatedAt: v.optional(v.number()),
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
    if (currentProduct.status === "archived") {
      refuse(
        "PRODUCT_ARCHIVED",
        "This product was deleted, so it can't change."
      );
    }
    if (
      args.expectedUpdatedAt !== undefined &&
      args.expectedUpdatedAt !== currentProduct.updatedAt
    ) {
      refuse(
        "PRODUCT_CHANGED",
        "This product changed after you opened it. Reload the page, then make your changes again."
      );
    }

    const name = args.name.trim();
    if (!name) {
      throw new Error("Product name is required");
    }

    const description = args.description.trim();
    const resolvedSlug = await ensureUniqueProductSlug(
      ctx,
      args.slug ?? currentProduct.slug ?? name,
      args.productId
    );
    if (args.status === "active" && !description) {
      throw new Error("Description is required to publish");
    }

    if (args.status === "active") {
      await assertCanPublish(ctx, user._id);
    }

    assertPrices(args.price, args.compareAtPrice);

    if (args.files.length > MAX_FILE_COUNT) {
      throw new Error(`Maximum ${MAX_FILE_COUNT} product files allowed`);
    }

    if (args.galleryImages.length > MAX_GALLERY_IMAGE_COUNT) {
      throw new Error(
        `Maximum ${MAX_GALLERY_IMAGE_COUNT} gallery images allowed`
      );
    }

    const nextStorageIds = new Set<Id<"_storage">>([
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
            findPendingUpload(ctx, user._id, storageId)
          )
        )
      : [];

    if (newRegistrations.some((registration) => !registration)) {
      throw new Error("One or more files are not owned by the current user");
    }

    const now = Date.now();
    // Buyers keep what they paid for: files taken off a product someone has
    // bought stay in those buyers' libraries.
    const removedFiles = currentProduct.files.filter(
      (file) => !nextStorageIds.has(file.storageId)
    );
    const keptForBuyers =
      removedFiles.length > 0 && (await hasBuyers(ctx, currentProduct))
        ? removedFiles
        : [];
    const keptStorageIds = new Set(keptForBuyers.map((file) => file.storageId));
    const removedStorageIds = [...existingStorageIds].filter(
      (storageId) =>
        !(nextStorageIds.has(storageId) || keptStorageIds.has(storageId))
    );

    await ctx.db.patch(args.productId, {
      slug: resolvedSlug,
      name,
      description,
      category: normalizeCategoryValue(args.category),
      tags: args.tags,
      price: args.price,
      compareAtPrice: args.compareAtPrice,
      allowCustomPrice: args.allowCustomPrice,
      status: args.status,
      coverStorageId: args.coverStorageId,
      galleryImages: args.galleryImages,
      files: args.files,
      previousFiles: keptForBuyers.length
        ? [
            ...(currentProduct.previousFiles ?? []),
            ...keptForBuyers.map((file) => ({ ...file, removedAt: now })),
          ]
        : currentProduct.previousFiles,
      // Always later than before, so an older form is noticed even when two
      // saves land in the same millisecond.
      updatedAt: Math.max(now, currentProduct.updatedAt + 1),
    });

    await Promise.all(
      newRegistrations
        .filter((registration) => registration !== null)
        .map((registration) =>
          ctx.db.patch(registration._id, { attachedAt: now })
        )
    );

    await Promise.all(
      removedStorageIds.map((storageId) => deleteProductFile(ctx, storageId))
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
    if (await hasBuyers(ctx, product)) {
      await ctx.db.patch(product._id, {
        status: "archived",
        updatedAt: Date.now(),
      });
      return "archived" as const;
    }

    const storageIds = new Set([
      ...getStorageIdsFromProduct(product),
      ...(product.previousFiles ?? []).map((file) => file.storageId),
    ]);
    await ctx.db.delete(args.productId);

    await Promise.all(
      [...storageIds].map((storageId) => deleteProductFile(ctx, storageId))
    );

    return "deleted" as const;
  },
});

/** More than a checkout takes, so every cart that can be paid is covered. */
const CART_PRICES_LIMIT = 50;

/** Products shown on a category page at most, best sellers first. */
const CATALOG_LIMIT = 48;

const catalogProductValidator = v.object({
  _id: v.id("products"),
  category: v.string(),
  compareAtPrice: v.optional(v.number()),
  coverUrl: v.optional(v.string()),
  name: v.string(),
  price: v.number(),
  sales: v.number(),
  slug: v.string(),
  storeName: v.string(),
});

/** Whether someone's store can take an order, as checkout decides it. */
async function hasOpenStore(ctx: QueryCtx, ownerId: string) {
  const [owner, store] = await Promise.all([
    getPerson(ctx, ownerId),
    ctx.db
      .query("stores")
      .withIndex("by_owner_id", (q) => q.eq("ownerId", ownerId))
      .first(),
  ]);
  return owner !== null && store?.status === "active";
}

/** Today's prices for a cart. Anything no longer for sale is left out. */
export const getCartPrices = query({
  args: { productIds: v.array(v.string()) },
  returns: v.array(v.object({ price: v.number(), productId: v.string() })),
  handler: async (ctx, args) => {
    const products = await Promise.all(
      args.productIds.slice(0, CART_PRICES_LIMIT).map((id) => {
        const productId = ctx.db.normalizeId("products", id);
        return productId ? ctx.db.get(productId) : null;
      })
    );
    const sellerIds = [
      ...new Set(products.flatMap((product) => product?.userId ?? [])),
    ];
    const open = await Promise.all(
      sellerIds.map((sellerId) => hasOpenStore(ctx, sellerId))
    );
    const openSellers = new Set(sellerIds.filter((_id, index) => open[index]));
    return products.flatMap((product) =>
      product?.status === "active" && openSellers.has(product.userId)
        ? [{ price: product.price, productId: product._id }]
        : []
    );
  },
});

/**
 * What buyers can browse: published products from open stores, with how
 * many there are in each category. Pass a category to list only that one.
 */
export const listCatalog = query({
  args: { category: v.optional(v.string()) },
  returns: v.object({
    counts: v.record(v.string(), v.number()),
    products: v.array(catalogProductValidator),
  }),
  handler: async (ctx, args) => {
    const openStores = await ctx.db
      .query("stores")
      .withIndex("by_status", (q) => q.eq("status", "active"))
      .collect();
    // A store whose owner's account was deleted can't sell.
    const owners = await Promise.all(
      openStores.map((store) => getPerson(ctx, store.ownerId))
    );
    const stores = openStores.filter((_store, index) => owners[index]);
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
        return wanted && category !== wanted ? [] : [{ product, store }];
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
        sales: product.sales ?? 0,
        slug: product.slug ?? product._id,
        storeName: store.name,
      }))
    );

    return { counts, products };
  },
});
