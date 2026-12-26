import { describe, expect, test } from "bun:test";
import { HELP_ARTICLES, searchHelp } from "./help-articles";

describe("searchHelp", () => {
  test("an empty search shows everything", () => {
    expect(searchHelp(HELP_ARTICLES, "  ")).toHaveLength(HELP_ARTICLES.length);
  });

  test("matches every word, in any order and case", () => {
    const ids = searchHelp(HELP_ARTICLES, "BANK paid").map((a) => a.id);
    expect(ids).toEqual(["naira-price", "get-paid"]);
  });

  test("finds nothing for words no article holds", () => {
    expect(searchHelp(HELP_ARTICLES, "shipping zones")).toEqual([]);
  });
});
