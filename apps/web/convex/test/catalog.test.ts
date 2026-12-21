import { beforeEach, describe, expect, test } from "bun:test";
import type { TestBackend } from "./harness.utils";
import { api, createTestBackend, createUser } from "./harness.utils";

let t: TestBackend;

async function addStore(
  status: "active" | "draft",
  products: Array<{ category: string; name: string; sales: number }>
) {
  const owner = await createUser(t, { userType: "seller" });
  const now = Date.now();
  await t.run(async (ctx) => {
    await ctx.db.insert("stores", {
      createdAt: now,
      name: `Store ${owner.name}`,
      ownerId: owner._id,
      slug: `store-${owner._id.slice(-6)}`,
      status,
      updatedAt: now,
    });
    for (const product of products) {
      // biome-ignore lint/performance/noAwaitInLoops: test setup
      await ctx.db.insert("products", {
        allowCustomPrice: false,
        category: product.category,
        createdAt: now,
        description: "A product.",
        files: [],
        name: product.name,
        price: 10,
        sales: product.sales,
        slug: product.name.toLowerCase().replace(/\s+/gu, "-"),
        status: "active",
        tags: [],
        updatedAt: now,
        userId: owner._id,
      });
    }
  });
}

beforeEach(async () => {
  t = createTestBackend();
  await addStore("active", [
    { category: "Templates", name: "Planner", sales: 3 },
    { category: "courses", name: "Figma course", sales: 9 },
  ]);
  await addStore("active", [
    { category: "templates", name: "Resume", sales: 5 },
  ]);
  await addStore("draft", [
    { category: "templates", name: "Hidden", sales: 99 },
  ]);
});

describe("listCatalog", () => {
  test("lists published products from open stores, best sellers first", async () => {
    const catalog = await t.query(api.products.listCatalog, {});
    expect(catalog.products.map((product) => product.name)).toEqual([
      "Figma course",
      "Resume",
      "Planner",
    ]);
    expect(catalog.counts).toEqual({ courses: 1, templates: 2 });
  });

  test("links a product with no stored slug by its id", async () => {
    const owner = await createUser(t, { userType: "seller" });
    const now = Date.now();
    const productId = await t.run(async (ctx) => {
      await ctx.db.insert("stores", {
        createdAt: now,
        name: "Old store",
        ownerId: owner._id,
        slug: "old-store",
        status: "active",
        updatedAt: now,
      });
      return await ctx.db.insert("products", {
        allowCustomPrice: false,
        category: "ebooks",
        createdAt: now,
        description: "Made before slugs.",
        files: [],
        name: "Old guide",
        price: 5,
        status: "active",
        tags: [],
        updatedAt: now,
        userId: owner._id,
      });
    });
    const catalog = await t.query(api.products.listCatalog, {
      category: "ebooks",
    });
    const slug = catalog.products[0]?.slug ?? "";
    expect(slug).toBe(productId);
    const page = await t.query(api.products.getPublicProductBySlug, {
      slugOrId: slug,
    });
    expect(page?.name).toBe("Old guide");
  });

  test("filters by category, whatever its case", async () => {
    const catalog = await t.query(api.products.listCatalog, {
      category: "Templates",
    });
    expect(catalog.products.map((product) => product.name)).toEqual([
      "Resume",
      "Planner",
    ]);
    expect(catalog.products[0]?.storeName).toContain("Store");
  });

  test("counts and lists unknown categories under Other", async () => {
    await addStore("active", [{ category: "Music", name: "Beat", sales: 1 }]);
    const all = await t.query(api.products.listCatalog, {});
    expect(all.counts.other).toBe(1);
    expect(all.counts.music).toBeUndefined();
    const other = await t.query(api.products.listCatalog, {
      category: "other",
    });
    expect(other.products.map((product) => product.name)).toEqual(["Beat"]);
    expect(other.products[0]?.category).toBe("other");
  });
});
