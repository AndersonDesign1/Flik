import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import type { TestBackend } from "./harness.utils";
import { api, createTestBackend, signInAs } from "./harness.utils";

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
    await expect(
      t.mutation(api.feedback.submitFeedback, {
        type: "bug",
        subject: "Signed out",
        message: "This should not save without a signed-in person.",
      })
    ).rejects.toThrow();
  });
});
