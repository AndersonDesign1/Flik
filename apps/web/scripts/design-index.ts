// Rewrites the component index in .claude/skills/flik-design/SKILL.md from
// src/lib/design-catalog.ts. Run with `bun run design:index`.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  CATALOG_INDEX_END,
  CATALOG_INDEX_START,
  catalogIndexMarkdown,
} from "../src/lib/design-catalog";

const skill = join(
  import.meta.dir,
  "..",
  "..",
  "..",
  ".claude",
  "skills",
  "flik-design",
  "SKILL.md"
);
const text = readFileSync(skill, "utf8");
const start = text.indexOf(CATALOG_INDEX_START);
const end = text.indexOf(CATALOG_INDEX_END);
if (start === -1 || end < start) {
  throw new Error("SKILL.md has no catalog markers");
}
writeFileSync(
  skill,
  `${text.slice(0, start + CATALOG_INDEX_START.length)}\n${catalogIndexMarkdown()}\n${text.slice(end)}`
);
console.log("Updated the component index in SKILL.md");
