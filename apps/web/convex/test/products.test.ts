import { beforeEach, describe, expect, test } from "bun:test";
import type { Id } from "../_generated/dataModel";
import type { TestBackend, TestUser } from "./harness.utils";
import {
  api,
  createTestBackend,
  createUser,
  productArgs,
  signInAs,
  uploadFile,
} from "./harness.utils";

let t: TestBackend;
let seller: TestUser;

beforeEach(async () => {
  t = createTestBackend();
  seller = await createUser(t, { userType: "seller" });
  signInAs(seller);
});

function fileEntry(storageId: Id<"_storage">, fileName = "file.pdf") {
  return {
    storageId: storageId as never,
    fileName,
    fileSize: 9,
    mimeType: "application/pdf",
  };
}

async function storageExists(storageId: Id<"_storage">) {
  return await t.run(
    async (ctx) => (await ctx.storage.get(storageId)) !== null
  );
}

describe("who can sell", () => {
  test("a buyer without a seller workspace cannot create products", async () => {
    signInAs(await createUser(t, { userType: "buyer" }));
    await expect(
      t.mutation(api.products.createProduct, productArgs())
    ).rejects.toThrow("Seller workspace required");
  });

  test("a buyer cannot get an upload URL", async () => {
    signInAs(await createUser(t, { userType: "buyer" }));
    await expect(
      t.mutation(api.products.generateProductUploadUrl, {})
    ).rejects.toThrow("Seller workspace required");
  });

  test("'both' accounts can sell", async () => {
    signInAs(await createUser(t, { userType: "both" }));
    await expect(
      t.mutation(api.products.createProduct, productArgs())
    ).resolves.toBeDefined();
  });
});

describe("createProduct rules", () => {
  test("publishing needs a description, drafts do not", async () => {
    await expect(
      t.mutation(
        api.products.createProduct,
        productArgs({ description: "   ", status: "active" })
      )
    ).rejects.toThrow("Description is required to publish");

    await expect(
      t.mutation(
        api.products.createProduct,
        productArgs({ description: "", status: "draft" })
      )
    ).resolves.toBeDefined();
  });

  test("price cannot be negative", async () => {
    await expect(
      t.mutation(api.products.createProduct, productArgs({ price: -1 }))
    ).rejects.toThrow("between $1 and $1,000");
  });

  test("a free product is allowed", async () => {
    await expect(
      t.mutation(api.products.createProduct, productArgs({ price: 0 }))
    ).resolves.toBeDefined();
  });

  test("a naira price is saved, shown to customers and can be cleared", async () => {
    await t.run(async (ctx) => {
      await ctx.db.insert("stores", {
        name: "Naira store",
        slug: "naira-store",
        ownerId: seller._id,
        status: "active",
        createdAt: 1,
        updatedAt: 1,
      });
    });
    const productId = await t.mutation(
      api.products.createProduct,
      productArgs({ price: 12, priceNgn: 15_000 })
    );
    const slugOrId: string = productId;

    signInAs(null);
    const shown = await t.query(api.products.getPublicProductBySlug, {
      slugOrId,
    });
    expect(shown?.priceNgn).toBe(15_000);
    const catalog = await t.query(api.products.listCatalog, {});
    expect(catalog.products[0]?.priceNgn).toBe(15_000);
    const store = await t.query(api.stores.getStoreBySlug, {
      slug: "naira-store",
    });
    expect(store?.products[0]?.priceNgn).toBe(15_000);

    signInAs(seller);
    const form = await t.query(api.products.getMyProductForEdit, { slugOrId });
    expect(form?.priceNgn).toBe(15_000);
    await t.mutation(api.products.updateProduct, {
      productId,
      ...productArgs({ price: 12 }),
    });
    const saved = () => t.run(async (ctx) => ctx.db.get(productId));
    // A tab from before naira prices doesn't send one, and can't erase it.
    expect((await saved())?.priceNgn).toBe(15_000);
    await t.mutation(api.products.updateProduct, {
      productId,
      ...productArgs({ price: 12 }),
      priceNgn: null,
    });
    expect((await saved())?.priceNgn).toBeUndefined();
  });

  test("prices in other currencies are shown, kept and taken off", async () => {
    signInAs(seller);
    await t.run(async (ctx) => {
      await ctx.db.insert("stores", {
        name: "World store",
        slug: "world-store",
        ownerId: seller._id,
        status: "active",
        createdAt: 1,
        updatedAt: 1,
      });
    });
    const prices = { GBP: 9, KES: 1200 };
    const productId = await t.mutation(api.products.createProduct, {
      ...productArgs({ price: 12 }),
      prices,
    });
    const slugOrId: string = productId;
    const form = await t.query(api.products.getMyProductForEdit, { slugOrId });
    expect(form?.prices).toEqual(prices);
    const shown = await t.query(api.products.getPublicProductBySlug, {
      slugOrId,
    });
    expect(shown?.prices).toEqual(prices);
    const catalog = await t.query(api.products.listCatalog, {});
    expect(catalog.products[0]?.prices).toEqual(prices);
    const store = await t.query(api.stores.getStoreBySlug, {
      slug: "world-store",
    });
    expect(store?.products[0]?.prices).toEqual(prices);

    const update = async (changes: { price?: number; prices?: object }) => {
      await t.mutation(api.products.updateProduct, {
        productId,
        ...productArgs({ price: 12 }),
        ...changes,
      });
      const saved = await t.run(async (ctx) => ctx.db.get(productId));
      return saved?.prices;
    };
    // An older tab doesn't send them, and can't erase them.
    expect(await update({})).toEqual(prices);
    await expect(update({ prices: { KES: 1200.5 } })).rejects.toThrow("whole");
    await expect(update({ prices: { GBP: 9000 } })).rejects.toThrow("between");
    expect(await update({ prices: { GBP: 8 } })).toEqual({ GBP: 8 });
    expect(await update({ prices: {} })).toEqual({});
    await update({ prices });
    expect(await update({ price: 0 })).toBeUndefined();
  });

  test("a naira price has to be sensible, and never on a free product", async () => {
    signInAs(seller);
    for (const priceNgn of [-100, 0, 99, 7_000_001]) {
      // biome-ignore lint/performance/noAwaitInLoops: one mutation at a time
      await expect(
        t.mutation(api.products.createProduct, productArgs({ priceNgn }))
      ).rejects.toThrow("between");
    }
    await expect(
      t.mutation(
        api.products.createProduct,
        productArgs({ price: 0, priceNgn: 5000 })
      )
    ).rejects.toThrow("free");

    const productId = await t.mutation(
      api.products.createProduct,
      productArgs()
    );
    await expect(
      t.mutation(api.products.updateProduct, {
        productId,
        ...productArgs({ priceNgn: 1 }),
      })
    ).rejects.toThrow("between");
  });

  test("only the owner can set a naira price", async () => {
    signInAs(seller);
    const productId = await t.mutation(
      api.products.createProduct,
      productArgs()
    );
    signInAs(await createUser(t, { userType: "seller" }));
    await expect(
      t.mutation(api.products.updateProduct, {
        productId,
        ...productArgs({ priceNgn: 500 }),
      })
    ).rejects.toThrow("Product not found");
  });

  test("compare-at price must not be below the price", async () => {
    await expect(
      t.mutation(
        api.products.createProduct,
        productArgs({ price: 20, compareAtPrice: 10 })
      )
    ).rejects.toThrow(
      "Compare-at price must be greater than or equal to price"
    );

    await expect(
      t.mutation(
        api.products.createProduct,
        productArgs({ price: 20, compareAtPrice: 30, name: "On sale" })
      )
    ).resolves.toBeDefined();
  });

  test("the product URL comes from the name and must be unique", async () => {
    const id = await t.mutation(
      api.products.createProduct,
      productArgs({ name: "  My Great Preset!! " })
    );
    const product = await t.run(async (ctx) => ctx.db.get(id));
    expect(product?.slug).toBe("my-great-preset");
    expect(product?.category).toBe("templates");

    signInAs(await createUser(t, { userType: "seller" }));
    await expect(
      t.mutation(
        api.products.createProduct,
        productArgs({ name: "My great preset" })
      )
    ).rejects.toThrow("That product URL is already taken");
  });

  test("a seller cannot attach a file uploaded by someone else", async () => {
    const otherSeller = await createUser(t, { userType: "seller" });
    const theirFile = await uploadFile(t, otherSeller);

    signInAs(seller);
    await expect(
      t.mutation(
        api.products.createProduct,
        productArgs({ files: [fileEntry(theirFile)] })
      )
    ).rejects.toThrow("not owned by the current user");
  });

  test("attaching an upload uses up its pending registration", async () => {
    const file = await uploadFile(t, seller);
    await t.mutation(
      api.products.createProduct,
      productArgs({ files: [fileEntry(file)] })
    );

    // The file now belongs to the product, so it can no longer be deleted
    // as a pending upload.
    await expect(
      t.mutation(api.products.deleteUploadedFile, { storageId: file })
    ).rejects.toThrow("Only pending uploads can be deleted directly");
    expect(await storageExists(file)).toBe(true);
  });
});

describe("editing and deleting", () => {
  test("another seller cannot edit or delete my product", async () => {
    const productId = await t.mutation(
      api.products.createProduct,
      productArgs()
    );

    signInAs(await createUser(t, { userType: "seller" }));
    await expect(
      t.mutation(api.products.updateProduct, {
        productId,
        ...productArgs({ name: "Hijacked" }),
      })
    ).rejects.toThrow("Product not found");
    await expect(
      t.mutation(api.products.deleteProduct, { productId })
    ).rejects.toThrow("Product not found");

    const product = await t.run(async (ctx) => ctx.db.get(productId));
    expect(product?.name).toBe("Notion Planner");
  });

  test("an edit can keep its own URL", async () => {
    const productId = await t.mutation(
      api.products.createProduct,
      productArgs()
    );
    await expect(
      t.mutation(api.products.updateProduct, {
        productId,
        ...productArgs({ price: 15 }),
      })
    ).resolves.toBe(productId);
  });

  test("removing a file from a product deletes it from storage", async () => {
    const kept = await uploadFile(t, seller, "kept.pdf");
    const removed = await uploadFile(t, seller, "removed.pdf");
    const productId = await t.mutation(
      api.products.createProduct,
      productArgs({ files: [fileEntry(kept), fileEntry(removed)] })
    );

    await t.mutation(api.products.updateProduct, {
      productId,
      ...productArgs({ files: [fileEntry(kept, "kept.pdf")] }),
    });

    expect(await storageExists(kept)).toBe(true);
    expect(await storageExists(removed)).toBe(false);
  });

  test("deleting a product deletes its files", async () => {
    const file = await uploadFile(t, seller);
    const productId = await t.mutation(
      api.products.createProduct,
      productArgs({ files: [fileEntry(file)] })
    );

    expect(await t.mutation(api.products.deleteProduct, { productId })).toBe(
      "deleted"
    );

    expect(await t.run(async (ctx) => ctx.db.get(productId))).toBeNull();
    expect(await storageExists(file)).toBe(false);
  });

  test("a product with sales is archived, and buyers keep the file", async () => {
    const file = await uploadFile(t, seller);
    const productId = await t.mutation(
      api.products.createProduct,
      productArgs({ files: [fileEntry(file)] })
    );
    const buyer = await createUser(t);
    await t.run(async (ctx) => {
      const now = Date.now();
      const storeId = await ctx.db.insert("stores", {
        name: "Store",
        slug: "store",
        ownerId: seller._id,
        status: "active",
        createdAt: now,
        updatedAt: now,
      });
      const orderId = await ctx.db.insert("orders", {
        buyerId: buyer._id,
        sellerId: seller._id,
        storeId,
        items: [{ productId, name: "Product", price: 10 }],
        currency: "USD",
        amountMinor: 1000,
        platformFeeMinor: 70,
        feeRate: 0.07,
        status: "paid",
        createdAt: now,
        updatedAt: now,
      });
      await ctx.db.insert("purchases", {
        buyerId: buyer._id,
        productId,
        orderId,
        createdAt: now,
      });
    });

    expect(await t.mutation(api.products.deleteProduct, { productId })).toBe(
      "archived"
    );

    const product = await t.run(async (ctx) => ctx.db.get(productId));
    expect(product?.status).toBe("archived");
    expect(await storageExists(file)).toBe(true);
  });
});

describe("public product page", () => {
  test("drafts are not visible to the public", async () => {
    await t.mutation(
      api.products.createProduct,
      productArgs({ name: "Secret draft", status: "draft" })
    );

    signInAs(null);
    expect(
      await t.query(api.products.getPublicProductBySlug, {
        slugOrId: "secret-draft",
      })
    ).toBeNull();
  });

  test("an active product is found by URL, without exposing file storage IDs", async () => {
    const file = await uploadFile(t, seller, "planner.pdf");
    await t.mutation(
      api.products.createProduct,
      productArgs({ files: [fileEntry(file, "planner.pdf")] })
    );

    signInAs(null);
    const product = await t.query(api.products.getPublicProductBySlug, {
      slugOrId: "Notion-Planner",
    });

    expect(product?.name).toBe("Notion Planner");
    expect(product?.files).toEqual([
      { fileName: "planner.pdf", fileSize: 9, mimeType: "application/pdf" },
    ]);
    expect(JSON.stringify(product)).not.toContain(file);
  });
});
