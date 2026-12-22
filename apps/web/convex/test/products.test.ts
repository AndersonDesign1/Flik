import { beforeEach, describe, expect, test } from "bun:test";
import type { Id } from "../_generated/dataModel";
import type { TestBackend, TestUser } from "./harness.utils";
import {
  api,
  createTestBackend,
  createUser,
  internal,
  openStore,
  productArgs,
  signInAs,
  uploadFile,
} from "./harness.utils";

let t: TestBackend;
let seller: TestUser;
let storeId: Id<"stores">;

beforeEach(async () => {
  t = createTestBackend();
  seller = await createUser(t, { userType: "seller" });
  storeId = await openStore(t, seller);
  signInAs(seller);
});

async function sellTo(buyer: TestUser, productId: Id<"products">, at: number) {
  await t.run(async (ctx) => {
    const orderId = await ctx.db.insert("orders", {
      amountMinor: 1200,
      buyerId: buyer._id,
      createdAt: at,
      currency: "USD",
      feeRate: 0.07,
      items: [{ name: "Product", price: 12, productId }],
      platformFeeMinor: 84,
      sellerId: seller._id,
      status: "paid",
      storeId,
      updatedAt: at,
    });
    await ctx.db.insert("purchases", {
      buyerId: buyer._id,
      createdAt: at,
      orderId,
      productId,
    });
  });
}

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
    const both = await createUser(t, { userType: "both" });
    await openStore(t, both);
    signInAs(both);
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
    ).rejects.toThrow("needs to be a number");
  });

  test("a free product is allowed", async () => {
    await expect(
      t.mutation(api.products.createProduct, productArgs({ price: 0 }))
    ).resolves.toBeDefined();
  });

  test("compare-at price must not be below the price", async () => {
    await expect(
      t.mutation(
        api.products.createProduct,
        productArgs({ price: 20, compareAtPrice: 10 })
      )
    ).rejects.toThrow("needs to be at least the price");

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

    const other = await createUser(t, { userType: "seller" });
    await openStore(t, other);
    signInAs(other);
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
    await sellTo(buyer, productId, Date.now());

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

describe("prices", () => {
  test.each([0.01, 1.234, Number.NaN, Number.POSITIVE_INFINITY])(
    "%p can't be a price",
    async (price) => {
      await expect(
        t.mutation(api.products.createProduct, productArgs({ price }))
      ).rejects.toThrow("price");
    }
  );

  test("two cents and ordinary cents are fine", async () => {
    for (const price of [0.02, 0.29, 19.99]) {
      // biome-ignore lint/performance/noAwaitInLoops: one product at a time
      const id = await t.mutation(
        api.products.createProduct,
        productArgs({ name: `Priced at ${price}`, price })
      );
      expect(id).toBeDefined();
    }
  });

  test("a cart gets today's prices, and nothing for what isn't sold", async () => {
    const productId = await t.mutation(
      api.products.createProduct,
      productArgs({ price: 15 })
    );
    const draftId = await t.mutation(
      api.products.createProduct,
      productArgs({ name: "Still a draft", status: "draft" })
    );
    signInAs(null);
    expect(
      await t.query(api.products.getCartPrices, {
        productIds: [productId, draftId, "not-an-id"],
      })
    ).toEqual([{ price: 15, productId }]);
  });

  test("nothing from a closed store can be bought", async () => {
    const productId = await t.mutation(
      api.products.createProduct,
      productArgs()
    );
    const prices = () =>
      t.query(api.products.getCartPrices, { productIds: [productId] });
    expect(await prices()).toHaveLength(1);

    await t.run(async (ctx) => {
      const store = await ctx.db
        .query("stores")
        .withIndex("by_owner_id", (q) => q.eq("ownerId", seller._id))
        .first();
      if (store) {
        await ctx.db.patch(store._id, { status: "draft" });
      }
    });
    expect(await prices()).toEqual([]);
  });
});

describe("publishing needs a store", () => {
  test("without one, only drafts can be saved", async () => {
    signInAs(await createUser(t, { userType: "seller" }));
    await expect(
      t.mutation(api.products.createProduct, productArgs())
    ).rejects.toThrow("Open your store");
    const productId = await t.mutation(
      api.products.createProduct,
      productArgs({ status: "draft" })
    );
    await expect(
      t.mutation(api.products.updateProduct, { productId, ...productArgs() })
    ).rejects.toThrow("Open your store");
  });
});

describe("files buyers paid for", () => {
  test("a removed file stays with earlier buyers, not later ones", async () => {
    const kept = await uploadFile(t, seller, "kept.pdf");
    const removed = await uploadFile(t, seller, "removed.pdf");
    const productId = await t.mutation(
      api.products.createProduct,
      productArgs({
        files: [fileEntry(kept, "kept.pdf"), fileEntry(removed, "removed.pdf")],
      })
    );
    const early = await createUser(t);
    const late = await createUser(t);
    await sellTo(early, productId, Date.now());

    await t.mutation(api.products.updateProduct, {
      productId,
      ...productArgs({ files: [fileEntry(kept, "kept.pdf")] }),
    });
    await sellTo(late, productId, Date.now() + 1000);

    expect(await storageExists(removed)).toBe(true);
    signInAs(early);
    const [mine] = await t.query(api.payments.listMyLibrary, {});
    expect(mine.files.map((file) => file.fileName)).toEqual([
      "kept.pdf",
      "removed.pdf",
    ]);
    expect(
      await t.query(api.payments.getMyDownloadUrl, { fileIndex: 1, productId })
    ).toBeString();

    signInAs(late);
    const [theirs] = await t.query(api.payments.listMyLibrary, {});
    expect(theirs.files.map((file) => file.fileName)).toEqual(["kept.pdf"]);
    expect(
      await t.query(api.payments.getMyDownloadUrl, { fileIndex: 1, productId })
    ).toBeNull();
  });
});

describe("files in use", () => {
  test("someone else can't register a file and then delete it", async () => {
    const file = await uploadFile(t, seller);
    await t.mutation(
      api.products.createProduct,
      productArgs({ files: [fileEntry(file)] })
    );
    signInAs(await createUser(t, { userType: "seller" }));
    await expect(
      t.mutation(api.products.registerUploadedFile, {
        fileName: "mine.pdf",
        fileSize: 9,
        storageId: file,
      })
    ).rejects.toThrow("can't be used");
    await expect(
      t.mutation(api.products.deleteUploadedFile, { storageId: file })
    ).rejects.toThrow("Only pending uploads");
    await expect(
      t.mutation(api.profiles.setAvatar, { storageId: file })
    ).rejects.toThrow("can't be used");
    expect(await storageExists(file)).toBe(true);
  });

  test("a file from long ago can't be claimed, even with no record of it", async () => {
    const storageId = await t.run(async (ctx) =>
      ctx.storage.store(new Blob(["old"]))
    );
    const realNow = Date.now;
    Date.now = () => realNow() + 2 * 24 * 60 * 60 * 1000;
    try {
      await expect(
        t.mutation(api.products.registerUploadedFile, {
          fileName: "old.pdf",
          fileSize: 3,
          storageId,
        })
      ).rejects.toThrow("can't be used");
    } finally {
      Date.now = realNow;
    }
  });

  test("the owner can't attach one upload to two products", async () => {
    const file = await uploadFile(t, seller);
    await t.mutation(
      api.products.createProduct,
      productArgs({ files: [fileEntry(file)] })
    );
    await expect(
      t.mutation(
        api.products.createProduct,
        productArgs({ files: [fileEntry(file)], name: "Second one" })
      )
    ).rejects.toThrow("not owned");
  });
});

describe("saving an old form", () => {
  test("a form opened before another save is refused", async () => {
    await t.mutation(api.products.createProduct, productArgs());
    const opened = await t.query(api.products.getMyProductForEdit, {
      slugOrId: "notion-planner",
    });
    if (!opened) {
      throw new Error("Product not found");
    }
    const save = (name: string) =>
      t.mutation(api.products.updateProduct, {
        expectedUpdatedAt: opened.updatedAt,
        productId: opened._id,
        ...productArgs({ name }),
      });
    await save("First save");
    await expect(save("Old form")).rejects.toThrow("changed after you opened");
    const product = await t.run(async (ctx) => ctx.db.get(opened._id));
    expect(product?.name).toBe("First save");
  });

  test("a deleted product can't come back from an open form", async () => {
    const productId = await t.mutation(
      api.products.createProduct,
      productArgs()
    );
    await sellTo(await createUser(t), productId, Date.now());
    await t.mutation(api.products.deleteProduct, { productId });
    await expect(
      t.mutation(api.products.updateProduct, { productId, ...productArgs() })
    ).rejects.toThrow("was deleted");
  });

  test("renaming a product keeps its link", async () => {
    const productId = await t.mutation(
      api.products.createProduct,
      productArgs({ slug: "my-own-link" })
    );
    await t.mutation(api.products.updateProduct, {
      productId,
      ...productArgs({ name: "A new name" }),
    });
    const product = await t.run(async (ctx) => ctx.db.get(productId));
    expect(product?.slug).toBe("my-own-link");
  });
});

describe("a seller whose account was deleted", () => {
  test("their store and products leave the shop, but not the library", async () => {
    const productId = await t.mutation(
      api.products.createProduct,
      productArgs()
    );
    const buyer = await createUser(t);
    await sellTo(buyer, productId, Date.now());
    await t.mutation(internal.profiles.closeDeletedAccount, {
      email: seller.email,
      userId: seller._id,
    });

    signInAs(buyer);
    expect(
      await t.query(api.products.getPublicProductBySlug, {
        slugOrId: "notion-planner",
      })
    ).toBeNull();
    const store = await t.run(async (ctx) => ctx.db.get(storeId));
    expect(store?.status).toBe("draft");
    expect(await t.query(api.payments.listMyLibrary, {})).toHaveLength(1);
  });
});
