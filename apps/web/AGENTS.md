## Design system

Before building or restyling UI, read `docs/design-system/README.md` (repo root). Use the semantic tokens from `src/app/globals.css` (`bg-surface-1`, `text-muted-foreground`, `bg-success-subtle text-success`, `font-display`…) and the components in `src/components/ui`, not raw palette classes or hex values. Change `globals.css` and `docs/design-system/tokens.json` together. `bun test` fails on colour classes that point at undefined colours.

## Pacing of the marketing pages

The home page's scroll pacing is approved and stays: one push of the scroll is one moment. Every marketing page follows it, with the same code (`Screens`, `Stops`, `useSteps`, `useDrift` in `src/components/landing`). Read `docs/design-system/pacing.md` before you add or change a section, and don't change the numbers there without asking.

## UI lint

Biome (through Ultracite) formats and lints everything. Outtrue runs on Oxlint beside it and checks UI code only, on its strict rule set: accessibility, design tokens, motion and Tailwind classes. Run `bun run lint:ui` in `apps/web`. Findings that were already in the code are listed in `lint/outtrue-baseline.json`, so only new ones fail. A file that ends up with fewer findings than its baseline count also fails: after fixing old findings, run `bun run lint:ui:baseline` and commit the smaller baseline.

## Tests

Run `bun test` in `apps/web`. Convex functions are tested against an in-memory backend in `convex/test/` (see `harness.utils.ts`: `createTestBackend`, `createUser`, `signInAs`). Any new mutation or query that checks the caller's role or ownership needs a test showing that a caller without access is refused.

## Payments

Payments go through Bachs (`convex/payments.ts`, `convex/lib/bachs.ts`; README "Payments"). Keep money in minor units (cents) in the database. Take prices from the database, never from the client. Grant access only from a verified webhook or a status check against Bachs, after the amount and currency match. Webhook handling must stay idempotent.

## Live and demo data

Live data and the `/demo` shop share one Convex deployment. Every row is live (no `realm` field) or demo (`realm: "demo"`), and the caller's realm comes from their account on the server (`convex/lib/realm.ts`). To keep them apart:

- Build every Convex function with `query`, `mutation`, `action` and their internal versions from `convex/lib/functions.ts`, never from `convex/_generated/server`. Those fence `ctx.db` and file storage to the caller's realm. A test in `convex/test/realm.test.ts` fails if a module imports the raw builders.
- Look people up with `getPerson`, `listPeople` and `mirrorAuthRole` from `convex/lib/people.ts`, never the Better Auth component directly.
- Give every new table a `realm: v.optional(v.literal("demo"))` field. A table without one can't be read at all, and the realm test fails.
- Call Bachs only through `bachsRequest(ctx, …)`, which refuses demo callers. Add a demo branch to any action that would reach the outside world.
- Seed or reset the demo with `bunx convex run demo:reset`. Its functions use the demo-only builders, so they can't touch live rows.
- Scheduled functions, crons and webhooks run with no signed-in caller, so they are live. Don't schedule work from a demo path.
- Never run tests, scripts or one-off mutations against live data to try a demo change.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
