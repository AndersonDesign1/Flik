/**
 * The demo shares this deployment with live data. These tests prove the fence
 * holds: a demo session can't see or change live rows, live pages never show
 * demo rows, and the demo seed only ever touches demo rows.
 */
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import type { Id } from "../_generated/dataModel";
import { scopeWriter } from "../lib/functions";
import { DEMO_VIEWER_EMAIL } from "../lib/realm";
import schema from "../schema";
import type { TestBackend, TestUser } from "./harness.utils";
import {
  api,
  createTestBackend,
  createUser,
  internal,
  signInAs,
} from "./harness.utils";

const CONVEX_DIR = join(import.meta.dir, "..");
const RAW_BUILDER_IMPORT =
  /import\s*\{[^}]*\}\s*from\s*["'][./]*_generated\/server["']/u;

let t: TestBackend;
let liveSeller: TestUser;
let liveAdmin: TestUser;
let demoViewer: TestUser;
let liveProductId: Id<"products">;
let liveStoreId: Id<"stores">;

async function seedDemo() {
  signInAs(null);
  await t.action(internal.demo.reset, {});
}

beforeEach(async () => {
  t = createTestBackend();
  liveSeller = await createUser(t, { name: "Live Seller", userType: "seller" });
  liveAdmin = await createUser(t, { name: "Live Admin", role: "super_admin" });
  const now = Date.now();
  ({ liveProductId, liveStoreId } = await t.run(async (ctx) => {
    const store = await ctx.db.insert("stores", {
      createdAt: now,
      name: "Live store",
      ownerId: liveSeller._id,
      slug: "live-store",
      status: "active",
      updatedAt: now,
    });
    const product = await ctx.db.insert("products", {
      allowCustomPrice: false,
      category: "templates",
      createdAt: now,
      description: "Real.",
      files: [],
      name: "Real planner",
      price: 10,
      slug: "real-planner",
      status: "active",
      tags: [],
      updatedAt: now,
      userId: liveSeller._id,
    });
    return { liveProductId: product, liveStoreId: store };
  }));

  await seedDemo();
  // The seed made the demo account; sign in as it the way /demo does.
  const account = await t.run(async (ctx) => {
    const profile = await ctx.db
      .query("profiles")
      .withIndex("by_role", (q) => q.eq("role", "super_admin"))
      .filter((q) => q.eq(q.field("realm"), "demo"))
      .first();
    return profile?.userId;
  });
  if (!account) {
    throw new Error("The seed made no demo account");
  }
  demoViewer = {
    _id: account,
    email: DEMO_VIEWER_EMAIL,
    emailVerified: true,
    name: "Maya Chen",
  };
});

afterEach(() => {
  signInAs(null);
});

describe("a demo session", () => {
  test("opens its own profile and store", async () => {
    signInAs(demoViewer);
    expect((await t.query(api.profiles.getProfile, {}))?.realm).toBe("demo");
    expect((await t.query(api.stores.getMyStore, {}))?.name).toBe(
      "Northwind Studio"
    );
  });

  test("keeps naira and dollars apart in its balance", async () => {
    signInAs(demoViewer);
    const before = await t.action(api.dashboard.getMyPayoutSummary, {});
    await t.run(async (ctx) => {
      const order = (await ctx.db.query("orders").collect()).find(
        (row) => row.sellerId === demoViewer._id && row.status === "paid"
      );
      if (!order) {
        throw new Error("no demo sale");
      }
      const { _creationTime, _id, ...rest } = order;
      await ctx.db.insert("orders", {
        ...rest,
        amountMinor: 1_500_000,
        currency: "NGN",
        paidAt: Date.now(),
        platformFeeMinor: 85_000,
      });
    });
    const after = await t.action(api.dashboard.getMyPayoutSummary, {});
    if (!(before.connected && after.connected)) {
      throw new Error("demo payouts missing");
    }
    expect(after.balances).toEqual([
      ...before.balances,
      { availableMinor: 0, currency: "NGN", pendingMinor: 1_415_000 },
    ]);
  });

  test("can't see live stores or products", async () => {
    signInAs(demoViewer);
    expect(
      await t.query(api.stores.getStoreBySlug, { slug: "live-store" })
    ).toBeNull();
    expect(
      await t.query(api.products.getPublicProductBySlug, {
        slugOrId: "real-planner",
      })
    ).toBeNull();
    expect(
      await t.query(api.products.getPublicProductBySlug, {
        slugOrId: liveProductId,
      })
    ).toBeNull();
  });

  test("sees only demo people as a super admin", async () => {
    signInAs(demoViewer);
    const directory = await t.query(
      api.platform.getSuperAdminPeopleDirectory,
      {}
    );
    const ids = directory.people.map((person) => person._id);
    expect(ids.length).toBeGreaterThan(300);
    expect(ids).not.toContain(liveSeller._id);
    expect(ids).not.toContain(liveAdmin._id);
    const users = await t.query(api.profiles.getAllUsers, {});
    expect(users.map((user) => user._id)).not.toContain(liveAdmin._id);
  });

  test("can't change or delete live rows", async () => {
    signInAs(demoViewer);
    await expect(
      t.mutation(api.products.deleteProduct, { productId: liveProductId })
    ).rejects.toThrow();
    await expect(
      t.mutation(api.profiles.updateUserRole, {
        role: "staff",
        userId: liveSeller._id,
      })
    ).rejects.toThrow();
    const product = await t.run((ctx) => ctx.db.get(liveProductId));
    expect(product?.status).toBe("active");
    const profile = await t.run((ctx) =>
      ctx.db
        .query("profiles")
        .withIndex("by_user_id", (q) => q.eq("userId", liveSeller._id))
        .first()
    );
    expect(profile?.role).toBe("user");
  });

  test("saves land in the demo", async () => {
    signInAs(demoViewer);
    const id = await t.mutation(api.feedback.submitFeedback, {
      message: "This is a demo note about the dashboard.",
      subject: "Demo note",
      type: "other",
    });
    const row = await t.run((ctx) => ctx.db.get(id));
    expect(row?.realm).toBe("demo");
  });

  test("can't upload or change photos", async () => {
    signInAs(demoViewer);
    await expect(
      t.mutation(api.products.generateProductUploadUrl, {})
    ).rejects.toThrow("off in the demo");
    await expect(
      t.mutation(api.profiles.generateAvatarUploadUrl, {})
    ).rejects.toThrow("off in the demo");
  });

  test("checks out without real payments", async () => {
    signInAs(demoViewer);
    const realFetch = globalThis.fetch;
    globalThis.fetch = (() => {
      throw new Error("The demo must never call out");
    }) as unknown as typeof fetch;
    try {
      const productId = await t.run(async (ctx) => {
        const product = await ctx.db
          .query("products")
          .filter((q) =>
            q.and(
              q.eq(q.field("realm"), "demo"),
              q.neq(q.field("userId"), demoViewer._id),
              q.eq(q.field("status"), "active")
            )
          )
          .order("desc")
          .first();
        return product?._id;
      });
      if (!productId) {
        throw new Error("No demo product to buy");
      }
      const owned = await t.run((ctx) =>
        ctx.db
          .query("purchases")
          .withIndex("by_buyer_id_product_id", (q) =>
            q.eq("buyerId", demoViewer._id).eq("productId", productId)
          )
          .first()
      );
      if (owned) {
        await t.run((ctx) => ctx.db.delete(owned._id));
      }
      const result = await t.action(api.payments.startCheckout, {
        productIds: [productId],
      });
      expect(result.checkoutUrl).toBeNull();
      const order = await t.run((ctx) => ctx.db.get(result.orderId));
      expect(order?.status).toBe("paid");
      expect(order?.realm).toBe("demo");
    } finally {
      globalThis.fetch = realFetch;
    }
  });
});

describe("live sessions", () => {
  test("never see demo people, stores or products", async () => {
    signInAs(liveAdmin);
    const directory = await t.query(
      api.platform.getSuperAdminPeopleDirectory,
      {}
    );
    const ids = directory.people.map((person) => person._id);
    expect(ids).toContain(liveSeller._id);
    expect(ids).not.toContain(demoViewer._id);
    expect(ids.some((id) => id.startsWith("demo_person_"))).toBe(false);

    const products = await t.query(api.platform.listStaffProducts, {});
    expect(products.map((product) => product._id)).toEqual([liveProductId]);

    signInAs(null);
    expect(
      await t.query(api.stores.getStoreBySlug, {
        slug: "demo-northwind-studio",
      })
    ).toBeNull();
  });

  test("can't use the demo link prefix", async () => {
    signInAs(await createUser(t, { userType: "seller" }));
    await expect(
      t.mutation(api.stores.createStore, { name: "Mine", slug: "demo-mine" })
    ).rejects.toThrow("can't start with");
  });
});

describe("the demo seed", () => {
  test("leaves live rows alone, however often it runs", async () => {
    const countLive = () =>
      t.run(async (ctx) => {
        let total = 0;
        for (const table of Object.keys(schema.tables)) {
          // biome-ignore lint/performance/noAwaitInLoops: a handful of tables
          const rows = await ctx.db
            .query(table as "profiles")
            .filter((q) => q.eq(q.field("realm"), undefined))
            .collect();
          total += rows.length;
        }
        return total;
      });
    const before = await countLive();
    await seedDemo();
    await seedDemo();
    expect(await countLive()).toBe(before);
    expect((await t.run((ctx) => ctx.db.get(liveStoreId)))?.name).toBe(
      "Live store"
    );
  });

  test("reuses its cover images on every reset", async () => {
    const countFiles = () =>
      t.run(
        async (ctx) => (await ctx.db.system.query("_storage").collect()).length
      );
    const before = await countFiles();
    await seedDemo();
    await seedDemo();
    expect(await countFiles()).toBe(before);
  });
});

describe("the fenced database", () => {
  test("won't move a row between live and demo", async () => {
    await t.run(async (ctx) => {
      const live = scopeWriter(ctx.db, "live");
      const demo = scopeWriter(ctx.db, "demo");
      await expect(
        live.insert("feedback", {
          createdAt: 1,
          message: "m",
          realm: "demo",
          subject: "s",
          type: "other",
          userId: "u",
        })
      ).rejects.toThrow("between live and demo");
      await expect(
        live.patch(liveProductId, { realm: "demo" })
      ).rejects.toThrow("between live and demo");
      await expect(demo.patch(liveProductId, { name: "x" })).rejects.toThrow();
      expect(await demo.get(liveProductId)).toBeNull();
    });
  });
});

describe("every module", () => {
  const files = (function walk(dir: string): string[] {
    return readdirSync(dir).flatMap((name) => {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) {
        return name === "_generated" || name === "test" || name === "betterAuth"
          ? []
          : walk(path);
      }
      return name.endsWith(".ts") && !name.endsWith(".test.ts") ? [path] : [];
    });
  })(CONVEX_DIR);

  test("builds its functions with the fenced builders", () => {
    const offenders = files.filter((file) => {
      const name = relative(CONVEX_DIR, file);
      if (name === "lib/functions.ts") {
        return false;
      }
      const source = readFileSync(file, "utf8");
      const raw = source.match(RAW_BUILDER_IMPORT);
      if (!raw) {
        return false;
      }
      const [statement] = raw;
      const names = statement
        .slice(statement.indexOf("{") + 1, statement.indexOf("}"))
        .split(",")
        .map((part) => part.trim());
      // http.ts may route requests; its handlers only call internal functions.
      const allowed = name === "http.ts" ? ["httpAction"] : [];
      return names.some((entry) => entry && !allowed.includes(entry));
    });
    expect(offenders.map((file) => relative(CONVEX_DIR, file))).toEqual([]);
  });

  test("looks people up through the realm-aware helpers", () => {
    const allowed = new Set([
      "auth.ts",
      "demo.ts",
      "lib/demo/auth.ts",
      "lib/directory.ts",
      "lib/functions.ts",
      "lib/people.ts",
    ]);
    const offenders = files.filter((file) => {
      const name = relative(CONVEX_DIR, file);
      const source = readFileSync(file, "utf8");
      return (
        !allowed.has(name) &&
        (source.includes("components.betterAuth") ||
          source.includes("getAnyUserById") ||
          source.includes("collectAllAuthUsers"))
      );
    });
    expect(offenders.map((file) => relative(CONVEX_DIR, file))).toEqual([]);
  });

  test("gives every table a realm field", () => {
    const missing = Object.entries(schema.tables)
      .filter(([, table]) => !("realm" in table.validator.fields))
      .map(([name]) => name);
    expect(missing).toEqual([]);
  });
});
