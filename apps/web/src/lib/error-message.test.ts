import { expect, test } from "bun:test";
import { ConvexError } from "convex/values";
import { getErrorMessage } from "./error-message";

test("shows the message a function meant for people", () => {
  expect(
    getErrorMessage(new ConvexError({ code: "X", message: "Read me." }), "No")
  ).toBe("Read me.");
  expect(getErrorMessage(new ConvexError("Plain."), "No")).toBe("Plain.");
  expect(getErrorMessage(new ConvexError({ code: "X" }), "No")).toBe("No");
  expect(getErrorMessage(new Error("Oh"), "No")).toBe("Oh");
  expect(getErrorMessage("odd", "No")).toBe("No");
});
