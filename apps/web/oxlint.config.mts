import { withBaseline } from "outtrue";
import recommended from "outtrue/configs/recommended.json" with {
  type: "json",
};
import type { OxlintConfig } from "oxlint";
import { defineConfig } from "oxlint";
import baseline from "./lint/outtrue-baseline.json" with { type: "json" };

export default defineConfig(
  withBaseline(
    {
      categories: { correctness: "off" },
      extends: [recommended as OxlintConfig],
      ignorePatterns: [
        ".next/**",
        ".open-next/**",
        "convex/_generated/**",
        "node_modules/**",
      ],
      rules: {
        "outtrue/index-in-sync": "off",
        "outtrue/reduced-motion-guard": "error",
        "outtrue/semantic-tokens-only": "error",
        "outtrue/tabular-numbers": "error",
      },
      settings: {
        outtrue: {
          alias: { "@/": "src/" },
          primitives: "src/components/ui",
        },
      },
    },
    baseline
  )
);
