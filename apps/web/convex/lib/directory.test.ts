import { describe, expect, test } from "bun:test";
import type { QueryCtx } from "../_generated/server";
import {
  collectAllAuthUsers,
  isDirectoryUser,
  parsePaginatedUsersResponse,
} from "./directory";

const err = (m: string) => new Error(m);

describe("isDirectoryUser", () => {
  test("accepts a minimal valid user", () => {
    expect(isDirectoryUser({ _id: "u1", email: "a@b.com" })).toBe(true);
  });
  test("rejects missing id or email", () => {
    expect(isDirectoryUser({ email: "a@b.com" })).toBe(false);
    expect(isDirectoryUser({ _id: "u1" })).toBe(false);
    expect(isDirectoryUser(null)).toBe(false);
  });
  test("rejects wrong field types", () => {
    expect(isDirectoryUser({ _id: 1, email: "a@b.com" })).toBe(false);
    expect(isDirectoryUser({ _id: "u1", email: "a@b.com", name: 5 })).toBe(
      false
    );
  });
});

describe("parsePaginatedUsersResponse", () => {
  test("returns the page and cursor for a valid payload", () => {
    const out = parsePaginatedUsersResponse(
      { page: [{ _id: "u1", email: "a@b.com" }], continueCursor: null },
      err
    );
    expect(out.page).toHaveLength(1);
    expect(out.continueCursor).toBeNull();
    expect(out.isDone).toBe(true);
  });
  test("treats isDone as the end even with a non-null cursor", () => {
    const out = parsePaginatedUsersResponse(
      { page: [], continueCursor: "[]", isDone: true },
      err
    );
    expect(out.isDone).toBe(true);
  });
  test("keeps paging while isDone is false", () => {
    const out = parsePaginatedUsersResponse(
      { page: [], continueCursor: "next", isDone: false },
      err
    );
    expect(out.isDone).toBe(false);
    expect(out.continueCursor).toBe("next");
  });
  test("throws on a malformed isDone flag", () => {
    expect(() =>
      parsePaginatedUsersResponse(
        { page: [], continueCursor: null, isDone: "yes" },
        err
      )
    ).toThrow();
  });
  test("throws via the provided factory on a malformed page", () => {
    expect(() =>
      parsePaginatedUsersResponse({ page: "nope", continueCursor: null }, err)
    ).toThrow();
  });
  test("throws on a malformed cursor", () => {
    expect(() =>
      parsePaginatedUsersResponse({ page: [], continueCursor: 5 }, err)
    ).toThrow();
  });
});

describe("collectAllAuthUsers", () => {
  const ctxReturning = (pages: unknown[]) => {
    const cursors: (string | null)[] = [];
    const ctx = {
      runQuery: (
        _ref: unknown,
        args: { paginationOpts: { cursor: string | null } }
      ) => {
        cursors.push(args.paginationOpts.cursor);
        const page = pages[Math.min(cursors.length - 1, pages.length - 1)];
        return Promise.resolve(page);
      },
    } as unknown as QueryCtx;
    return { ctx, calls: () => cursors.length, cursors };
  };

  test("stops on isDone even when the cursor is not null", async () => {
    const { ctx, calls } = ctxReturning([
      {
        page: [{ _id: "u1", email: "a@b.com" }],
        continueCursor: "[]",
        isDone: true,
      },
    ]);
    const users = await collectAllAuthUsers(ctx, err);
    expect(users).toHaveLength(1);
    expect(calls()).toBe(1);
  });

  test("follows the cursor across pages", async () => {
    const { ctx, calls, cursors } = ctxReturning([
      {
        page: [{ _id: "u1", email: "a@b.com" }],
        continueCursor: "c1",
        isDone: false,
      },
      {
        page: [{ _id: "u2", email: "c@d.com" }],
        continueCursor: "[]",
        isDone: true,
      },
    ]);
    const users = await collectAllAuthUsers(ctx, err);
    expect(users.map((u) => u._id)).toEqual(["u1", "u2"]);
    expect(calls()).toBe(2);
    // The second request must ask for the page after "c1", not re-read page 1.
    expect(cursors).toEqual([null, "c1"]);
  });
});
