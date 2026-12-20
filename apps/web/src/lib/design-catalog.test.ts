import { describe, expect, test } from "bun:test";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  CATALOG_GROUPS,
  CATALOG_INDEX_END,
  CATALOG_INDEX_START,
  CATALOG_SKIPPED_UI_FILES,
  COMPONENT_CATALOG,
  catalogIndexMarkdown,
} from "./design-catalog";

const WEB = join(import.meta.dir, "..", "..");
const SKILL = join(
  WEB,
  "..",
  "..",
  ".claude",
  "skills",
  "flik-design",
  "SKILL.md"
);

describe("component catalog", () => {
  test("slugs are unique and groups are known", () => {
    const slugs = COMPONENT_CATALOG.map((entry) => entry.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const entry of COMPONENT_CATALOG) {
      expect(CATALOG_GROUPS).toContain(entry.group);
    }
  });

  test("every source file exists", () => {
    for (const entry of COMPONENT_CATALOG) {
      expect(existsSync(join(WEB, entry.source))).toBe(true);
    }
  });

  test("every file in src/components/ui is in the catalog", () => {
    const listed = new Set<string>(
      COMPONENT_CATALOG.map((entry) => entry.source)
    );
    const skipped = new Set<string>(CATALOG_SKIPPED_UI_FILES);
    const missing = readdirSync(join(WEB, "src", "components", "ui"))
      .filter((name) => name.endsWith(".tsx") && !skipped.has(name))
      .filter((name) => !listed.has(`src/components/ui/${name}`));
    expect(missing).toEqual([]);
  });

  test("the flik-design skill lists the same components", () => {
    const skill = readFileSync(SKILL, "utf8");
    const start = skill.indexOf(CATALOG_INDEX_START);
    const end = skill.indexOf(CATALOG_INDEX_END);
    expect(start).toBeGreaterThan(-1);
    expect(end).toBeGreaterThan(start);
    const index = skill.slice(start + CATALOG_INDEX_START.length, end).trim();
    expect(index).toBe(catalogIndexMarkdown());
  });
});
