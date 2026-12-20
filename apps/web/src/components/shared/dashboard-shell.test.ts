import { describe, expect, test } from "bun:test";
import { titleFor } from "./dashboard-shell";

const titles = {
  "/dashboard": "Home",
  "/dashboard/products": "Products",
  "/dashboard/payouts": "Payouts",
};

describe("titleFor", () => {
  test("names the page by its longest matching route", () => {
    expect(titleFor("/dashboard", "Dashboard", titles)).toBe("Home");
    expect(titleFor("/dashboard/payouts", "Dashboard", titles)).toBe("Payouts");
    expect(titleFor("/dashboard/products/new", "Dashboard", titles)).toBe(
      "Products"
    );
  });

  test("falls back when nothing matches or no titles are given", () => {
    expect(titleFor("/dashboard-x", "Dashboard", titles)).toBe("Dashboard");
    expect(titleFor("/dashboard/payouts", "Dashboard")).toBe("Dashboard");
  });
});
