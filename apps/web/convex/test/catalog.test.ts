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

describe("listCatalog search", () => {
  const names = async (search: string, category?: string) => {
    const catalog = await t.query(api.products.listCatalog, {
      category,
      search,
    });
    return catalog.products.map((product) => product.name);
  };

  test("matches product names, whatever their case", async () => {
    expect(await names("  FIGMA ")).toEqual(["Figma course"]);
  });

  test("needs every word, across name and category", async () => {
    expect(await names("course figma")).toEqual(["Figma course"]);
    expect(await names("figma templates")).toEqual([]);
  });

  test("matches store names and tags", async () => {
    await addStore("active", [
      { category: "design", name: "Brush set", sales: 1 },
    ]);
    await t.run(async (ctx) => {
      const product = await ctx.db
        .query("products")
        .withIndex("by_slug", (q) => q.eq("slug", "brush-set"))
        .unique();
      if (product) {
        await ctx.db.patch(product._id, { tags: ["watercolour"] });
      }
    });
    expect(await names("watercolour")).toEqual(["Brush set"]);
    // The department's name as buyers read it, not only how it's stored.
    expect(await names("Design assets")).toEqual(["Brush set"]);
    expect(await names("store")).toHaveLength(4);
  });

  test("narrows by category and keeps the counts whole", async () => {
    expect(await names("store", "courses")).toEqual(["Figma course"]);
    const catalog = await t.query(api.products.listCatalog, {
      search: "nothing like this",
    });
    expect(catalog.products).toEqual([]);
    expect(catalog.counts).toEqual({ courses: 1, templates: 2 });
  });

  test("treats blank text as no search", async () => {
    expect(await names("   ")).toHaveLength(3);
  });

  test("never finds drafts, closed stores or demo rows", async () => {
    await t.run(async (ctx) => {
      const planner = await ctx.db
        .query("products")
        .withIndex("by_slug", (q) => q.eq("slug", "planner"))
        .unique();
      if (!planner) {
        throw new Error("Missing product");
      }
      const { _creationTime, _id, ...copy } = planner;
      await ctx.db.insert("products", {
        ...copy,
        name: "Draft planner",
        status: "draft",
      });
      await ctx.db.insert("products", {
        ...copy,
        name: "Demo planner",
        realm: "demo",
      });
    });
    expect(await names("planner")).toEqual(["Planner"]);
    expect(await names("hidden")).toEqual([]);
  });
});
