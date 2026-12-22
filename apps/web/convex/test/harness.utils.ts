/**
 * Test harness for Convex functions.
 *
 * Runs the real queries and mutations against an in-memory Convex backend
 * (convex-test). The Better Auth component is registered for real, so role
 * changes that mirror into it can be checked. Only `authComponent` from
 * `convex/auth.ts` is replaced: that file is a Node action module that needs a
 * live Better Auth server, so tests choose the signed-in user with `signInAs`.
 */
import { mock } from "bun:test";

export interface TestUser {
  _id: string;
  email: string;
  emailVerified: boolean;
  name: string;
}

let currentUser: TestUser | null = null;
const knownUsers = new Map<string, TestUser>();

mock.module("../auth", () => ({
  authComponent: {
    getAuthUser: () =>
      currentUser
        ? Promise.resolve(currentUser)
        : Promise.reject(new Error("Unauthenticated")),
    safeGetAuthUser: async () => currentUser ?? undefined,
    getAnyUserById: async (_ctx: unknown, id: string) =>
      knownUsers.get(id) ?? null,
  },
  createAuth: () => {
    throw new Error("createAuth is not available in tests");
  },
}));

const { convexTest } = await import("convex-test");
const schema = (await import("../schema")).default;
const betterAuthSchema = (await import("../betterAuth/schema")).default;
export const { api, components, internal } = await import("../_generated/api");

const appModules = {
  "../_generated/api.js": () => import("../_generated/api"),
  "../_generated/server.js": () => import("../_generated/server"),
  "../dashboard.ts": () => import("../dashboard"),
  "../demo.ts": () => import("../demo"),
  "../feedback.ts": () => import("../feedback"),
  "../notifications.ts": () => import("../notifications"),
  "../payments.ts": () => import("../payments"),
  "../platform.ts": () => import("../platform"),
  "../products.ts": () => import("../products"),
  "../profiles.ts": () => import("../profiles"),
  "../stores.ts": () => import("../stores"),
  "../users.ts": () => import("../users"),
};

const betterAuthModules = {
  "../betterAuth/_generated/api.js": () =>
    import("../betterAuth/_generated/api"),
  "../betterAuth/_generated/server.js": () =>
    import("../betterAuth/_generated/server"),
  "../betterAuth/adapter.ts": () => import("../betterAuth/adapter"),
};

export function createTestBackend() {
  currentUser = null;
  knownUsers.clear();
  const t = convexTest(schema, appModules);
  t.registerComponent("betterAuth", betterAuthSchema, betterAuthModules);
  return t;
}

export type TestBackend = ReturnType<typeof createTestBackend>;

export function signInAs(user: TestUser | null) {
  currentUser = user;
}

type Role = "user" | "staff" | "super_admin";
type UserType = "buyer" | "seller" | "both";

interface CreateUserOptions {
  email?: string;
  emailVerified?: boolean;
  name?: string;
  onboardingCompleted?: boolean;
  /** Create a profile row. Defaults to true. */
  profile?: boolean;
  role?: Role;
  userType?: UserType;
}

let userCounter = 0;

/**
 * Creates a Better Auth user (in the component) and, by default, a Flik
 * profile for it. Returns the user as `getAuthUser` would.
 */
export async function createUser(
  t: TestBackend,
  options: CreateUserOptions = {}
): Promise<TestUser> {
  userCounter += 1;
  const email = options.email ?? `user${userCounter}@flik.test`;
  const name = options.name ?? `Test User${userCounter}`;
  const emailVerified = options.emailVerified ?? true;
  const now = Date.now();

  const created = (await t.mutation(components.betterAuth.adapter.create, {
    input: {
      model: "user",
      data: {
        name,
        email,
        emailVerified,
        createdAt: now,
        updatedAt: now,
        role: options.role ?? "user",
      },
    },
  })) as { _id: string };

  const user: TestUser = { _id: created._id, email, emailVerified, name };
  knownUsers.set(user._id, user);

  if (options.profile ?? true) {
    await t.run(async (ctx) => {
      await ctx.db.insert("profiles", {
        userId: user._id,
        userType: options.userType ?? "buyer",
        role: options.role ?? "user",
        onboardingCompleted: options.onboardingCompleted ?? true,
        createdAt: now,
        updatedAt: now,
      });
    });
  }

  return user;
}

export async function getBetterAuthRole(t: TestBackend, userId: string) {
  const doc = (await t.query(components.betterAuth.adapter.findOne, {
    model: "user",
    where: [{ field: "_id", operator: "eq", value: userId }],
  })) as { role?: string } | null;
  return doc?.role;
}

export async function getProfile(t: TestBackend, userId: string) {
  return await t.run(async (ctx) =>
    ctx.db
      .query("profiles")
      .withIndex("by_user_id", (q) => q.eq("userId", userId))
      .first()
  );
}

/** Opens a store, which a seller needs before they can publish. */
export async function openStore(t: TestBackend, owner: TestUser) {
  const now = Date.now();
  return await t.run(async (ctx) =>
    ctx.db.insert("stores", {
      createdAt: now,
      name: `${owner.name}’s store`,
      ownerId: owner._id,
      slug: `store-${owner._id}`,
      status: "active",
      updatedAt: now,
    })
  );
}

/** Stores a blob and registers it as the user's pending upload. */
export async function uploadFile(
  t: TestBackend,
  user: TestUser,
  fileName = "file.pdf"
) {
  const storageId = await t.run(async (ctx) =>
    ctx.storage.store(new Blob(["test file"]))
  );
  signInAs(user);
  await t.mutation(api.products.registerUploadedFile, {
    storageId,
    fileName,
    fileSize: 9,
    mimeType: "application/pdf",
  });
  return storageId;
}

export function productArgs(
  overrides: Partial<{
    name: string;
    slug: string;
    description: string;
    category: string;
    tags: string[];
    price: number;
    compareAtPrice: number;
    allowCustomPrice: boolean;
    status: "draft" | "active";
    files: Array<{
      storageId: never;
      fileName: string;
      fileSize: number;
      mimeType?: string;
    }>;
  }> = {}
) {
  return {
    name: "Notion Planner",
    description: "A planner for Notion.",
    category: "Templates",
    tags: ["notion"],
    price: 12,
    allowCustomPrice: false,
    status: "active" as const,
    galleryImages: [],
    files: [],
    ...overrides,
  };
}
