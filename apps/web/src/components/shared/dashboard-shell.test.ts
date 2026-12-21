import { describe, expect, test } from "bun:test";
import { titleFor } from "./dashboard-shell";

const titles = {
  "/sell": "Home",
  "/sell/products": "Products",
  "/sell/payouts": "Payouts",
};

describe("titleFor", () => {
  test("names the page by its longest matching route", () => {
    expect(titleFor("/sell", "Dashboard", titles)).toBe("Home");
    expect(titleFor("/sell/payouts", "Dashboard", titles)).toBe("Payouts");
    expect(titleFor("/sell/products/new", "Dashboard", titles)).toBe(
      "Products"
    );
  });

  test("falls back when nothing matches or no titles are given", () => {
    expect(titleFor("/dashboard-x", "Dashboard", titles)).toBe("Dashboard");
    expect(titleFor("/sell/payouts", "Dashboard")).toBe("Dashboard");
  });
});
