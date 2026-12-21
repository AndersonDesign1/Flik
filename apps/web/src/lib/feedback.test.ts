import { describe, expect, test } from "bun:test";
import { validateFeedback } from "./feedback";

describe("validateFeedback", () => {
  test("passes a subject and enough detail", () => {
    expect(
      validateFeedback({ subject: "Chart", message: "The dates overlap." })
    ).toEqual({});
  });

  test("flags each field on its own", () => {
    const errors = validateFeedback({ subject: "  ", message: "short" });
    expect(errors.subject).toBe("Add a subject.");
    expect(errors.message).toBe("Write at least 10 characters.");
  });
});
