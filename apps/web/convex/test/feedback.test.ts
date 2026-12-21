import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { HOURLY_LIMIT } from "../feedback";
import type { TestBackend, TestUser } from "./harness.utils";
import { api, createTestBackend, createUser, signInAs } from "./harness.utils";

let t: TestBackend;
let seller: TestUser;

beforeEach(async () => {
  t = createTestBackend();
  seller = await createUser(t, { userType: "seller" });
  signInAs(seller);
});

afterEach(() => {
  signInAs(null);
});

const valid = {
  type: "bug" as const,
  subject: "Chart dates overlap",
  message: "The first two dates on the sales chart run together.",
};

describe("submitFeedback", () => {
  test("saves trimmed feedback for the signed-in person", async () => {
    const id = await t.mutation(api.feedback.submitFeedback, {
      ...valid,
      subject: `  ${valid.subject}  `,
    });
    const saved = await t.run(async (ctx) => ctx.db.get(id));
    expect(saved?.userId).toBe(seller._id);
    expect(saved?.subject).toBe(valid.subject);
  });

  test("refuses an empty subject or a too-short message", async () => {
    await expect(
      t.mutation(api.feedback.submitFeedback, { ...valid, subject: " " })
    ).rejects.toThrow();
    await expect(
      t.mutation(api.feedback.submitFeedback, { ...valid, message: "short" })
    ).rejects.toThrow();
  });

  test("stops after the hourly limit", async () => {
    await Promise.all(
      Array.from({ length: HOURLY_LIMIT }, () =>
        t.mutation(api.feedback.submitFeedback, valid)
      )
    );
    await expect(
      t.mutation(api.feedback.submitFeedback, valid)
    ).rejects.toThrow("RATE_LIMITED");
  });

  test("refuses someone signed out", async () => {
    signInAs(null);
    await expect(
      t.mutation(api.feedback.submitFeedback, valid)
    ).rejects.toThrow();
  });
});
