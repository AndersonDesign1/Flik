import { beforeEach, describe, expect, test } from "bun:test";
import type { TestBackend, TestUser } from "./harness.utils";
import {
  api,
  createTestBackend,
  createUser,
  getProfile,
  productArgs,
  signInAs,
} from "./harness.utils";

let t: TestBackend;

beforeEach(() => {
  t = createTestBackend();
});

async function expectConvexErrorCode(promise: Promise<unknown>, code: string) {
  try {
    await promise;
  } catch (error) {
    expect((error as { data?: { code?: string } }).data?.code).toBe(code);
    return;
  }
  throw new Error(`Expected a ConvexError with code ${code}`);
}

describe("createStore", () => {
  test("needs a verified email", async () => {
    signInAs(await createUser(t, { emailVerified: false }));
    await expectConvexErrorCode(
      t.mutation(api.stores.createStore, { name: "My Shop" }),
      "EMAIL_NOT_VERIFIED"
    );
  });

  test("needs onboarding to be finished", async () => {
    signInAs(await createUser(t, { onboardingCompleted: false }));
    await expectConvexErrorCode(
      t.mutation(api.stores.createStore, { name: "My Shop" }),
      "ONBOARDING_REQUIRED"
    );
  });

  test("turns a buyer into a buyer-and-seller with a store URL from the name", async () => {
    const buyer = await createUser(t, { userType: "buyer" });
    signInAs(buyer);

    const store = await t.mutation(api.stores.createStore, {
      name: "Ada's Presets",
    });

    expect(store.slug).toBe("adas-presets");
    const profile = await getProfile(t, buyer._id);
    expect(profile?.userType).toBe("both");
    expect(profile?.storeName).toBe("Ada's Presets");
  });

  test("a second call returns the existing store instead of making another", async () => {
    signInAs(await createUser(t));
    const first = await t.mutation(api.stores.createStore, {
      name: "First Shop",
    });
    const second = await t.mutation(api.stores.createStore, {
      name: "Second Shop",
    });

    expect(second._id).toBe(first._id);
    expect(second.slug).toBe("first-shop");
  });

  test("two sellers cannot share a store URL", async () => {
    signInAs(await createUser(t));
    await t.mutation(api.stores.createStore, { name: "Studio" });

    signInAs(await createUser(t));
    await expectConvexErrorCode(
      t.mutation(api.stores.createStore, { name: "studio" }),
      "SLUG_TAKEN"
    );
  });
});

describe("public store page", () => {
  let seller: TestUser;

  beforeEach(async () => {
    seller = await createUser(t, { userType: "seller", name: "Ada" });
    signInAs(seller);
    await t.mutation(api.stores.createStore, { name: "Ada Studio" });

    const products = [
      {
        name: "Cheap Brushes",
        price: 5,
        category: "Brushes",
        tags: ["procreate"],
      },
      {
        name: "Mid Presets",
        price: 15,
        category: "Presets",
        tags: ["lightroom"],
      },
      {
        name: "Pricey Course",
        price: 99,
        category: "Courses",
        tags: ["video"],
      },
    ];
    for (const product of products) {
      // biome-ignore lint/performance/noAwaitInLoops: products are created in order so createdAt differs
      await t.mutation(api.products.createProduct, productArgs(product));
    }
    await t.mutation(
      api.products.createProduct,
      productArgs({ name: "Hidden Draft", status: "draft", price: 1 })
    );
    signInAs(null);
  });

  test("shows only active products", async () => {
    const store = await t.query(api.stores.getStoreBySlug, {
      slug: "ada-studio",
    });

    expect(store?.productCount).toBe(3);
    expect(store?.products.map((p) => p.name)).not.toContain("Hidden Draft");
    expect(store?.availableCategories).toEqual([
      "brushes",
      "courses",
      "presets",
    ]);
  });

  test("sorts by price", async () => {
    const asc = await t.query(api.stores.getStoreBySlug, {
      slug: "ada-studio",
      sort: "price_asc",
    });
    expect(asc?.products.map((p) => p.price)).toEqual([5, 15, 99]);

    const desc = await t.query(api.stores.getStoreBySlug, {
      slug: "ada-studio",
      sort: "price_desc",
    });
    expect(desc?.products.map((p) => p.price)).toEqual([99, 15, 5]);
  });

  test("filters by search, category and tag", async () => {
    const bySearch = await t.query(api.stores.getStoreBySlug, {
      slug: "ada-studio",
      search: "preset",
    });
    expect(bySearch?.products.map((p) => p.name)).toEqual(["Mid Presets"]);

    const byCategory = await t.query(api.stores.getStoreBySlug, {
      slug: "ada-studio",
      category: "COURSES",
    });
    expect(byCategory?.products.map((p) => p.name)).toEqual(["Pricey Course"]);

    const byTag = await t.query(api.stores.getStoreBySlug, {
      slug: "ada-studio",
      tag: "procreate",
    });
    expect(byTag?.products.map((p) => p.name)).toEqual(["Cheap Brushes"]);
  });

  test("pages are clamped to what exists", async () => {
    const page = await t.query(api.stores.getStoreBySlug, {
      slug: "ada-studio",
      pageSize: 2,
      page: 99,
      sort: "price_asc",
    });

    expect(page?.pageCount).toBe(2);
    expect(page?.page).toBe(2);
    expect(page?.products.map((p) => p.price)).toEqual([99]);
  });

  test("an unknown store returns nothing", async () => {
    expect(
      await t.query(api.stores.getStoreBySlug, { slug: "nope" })
    ).toBeNull();
  });

  test("the store URL is case-insensitive", async () => {
    const store = await t.query(api.stores.getStoreBySlug, {
      slug: "Ada-Studio",
    });
    expect(store?.name).toBe("Ada Studio");
  });
});
