# Flik

Flik is a modern, full-stack e-commerce platform built with Next.js, Convex, and Better Auth. It provides a seamless shopping experience with a high-performance storefront, a robust dashboard for merchants, and integrated staff management tools.

## Development

Currently under development.

```bash
bun install
bun run dev
```

## Monorepo

This repository now uses Bun workspaces and Turborepo.

- `apps/web`: the Next.js + Convex application
- `packages/*`: reserved for future shared internal packages

Run commands from the repository root:

```bash
bun run dev
bun run build
bun run lint
bun run typecheck
```

## Tests

```bash
cd apps/web && bun test
```

The tests run the real Convex queries and mutations against an in-memory backend ([convex-test](https://docs.convex.dev/testing/convex-test)), so no deployment or network is needed. They cover the rules that protect sellers and the platform:

- `convex/test/roles.test.ts`: who can change roles, send and claim invites, and bootstrap the first super admin
- `convex/test/products.test.ts`: who can sell, product validation, file ownership, and that drafts stay private
- `convex/test/stores.test.ts`: store creation rules and the public store page (filters, sorting, paging)
- `convex/test/platform.test.ts`: which workspaces each role sees, and that admin data is locked to the right roles
- `src/proxy.test.ts` and `src/lib/auth-permissions.test.ts`: login redirects, and what staff can do through Better Auth

GitHub Actions (`.github/workflows/ci.yml`) runs the typechecks and tests on every pull request and push to `main`. It also lints the files a pull request changes. The rest of the repo still has older lint errors, so CI doesn't lint every file yet.

`convex/test/harness.utils.ts` sets up the backend and lets a test pick the signed-in user with `signInAs`. When you add a mutation that checks who the caller is, add a test that a caller without access is refused.

## Design system

UI rules, tokens and component guidelines live in [`docs/design-system`](docs/design-system/README.md). Run the app and open `/design` to see the tokens and components live in light and dark.

## License

MIT
