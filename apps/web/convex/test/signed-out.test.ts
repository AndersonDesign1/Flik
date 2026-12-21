import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import type { TestBackend } from "./harness.utils";
import { api, createTestBackend, productArgs, signInAs } from "./harness.utils";

const SIGNED_OUT = /authenticated|sign|log in|unauthori[sz]ed/iu;

/**
 * A page asks for these before the browser has finished signing in. They
 * must answer as if signed out, not throw, or the page shows its error.
 */
let t: TestBackend;

beforeEach(() => {
  t = createTestBackend();
  signInAs(null);
});

afterEach(() => {
  signInAs(null);
});

describe("queries a page reads while sign-in is still loading", () => {
  test("answer empty instead of throwing", async () => {
    expect(await t.query(api.users.getCurrentUser, {})).toBeNull();
    expect(await t.query(api.platform.getWorkspaceAccess, {})).toBeNull();
    expect(await t.query(api.profiles.getProfile, {})).toBeNull();
    expect(await t.query(api.stores.getMyStore, {})).toBeNull();
    const products = await t.query(api.products.listMyProducts, {
      paginationOpts: { numItems: 10, cursor: null },
    });
    expect(products.page).toEqual([]);
    expect(await t.query(api.profiles.getAllUsers, {})).toEqual([]);
  });

  test("mutations still refuse a signed-out caller", async () => {
    const attempts = [
      () => t.mutation(api.products.createProduct, productArgs()),
      () => t.mutation(api.products.generateProductUploadUrl, {}),
      () => t.mutation(api.stores.updateMyStore, { name: "Signed out store" }),
      () => t.mutation(api.profiles.generateAvatarUploadUrl, {}),
      () => t.mutation(api.profiles.removeAvatar, {}),
      () =>
        t.mutation(api.profiles.inviteToRole, {
          email: "someone@example.com",
          role: "staff",
        }),
      () =>
        t.mutation(api.profiles.updateUserRole, {
          role: "staff",
          userId: "someone",
        }),
      () => t.mutation(api.profiles.promoteSelfToSuperAdmin, {}),
      () => t.mutation(api.profiles.syncMyBetterAuthRole, {}),
    ];
    const results = await Promise.allSettled(attempts.map((run) => run()));
    for (const result of results) {
      expect(result.status).toBe("rejected");
      if (result.status === "rejected") {
        expect(String(result.reason)).toMatch(SIGNED_OUT);
      }
    }
  });
});
