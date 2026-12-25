# Deploying apps/web to Cloudflare

Flik runs on **Cloudflare Workers** through the OpenNext adapter
(`@opennextjs/cloudflare`). The Vercel setup is untouched: Vercel keeps
running `next build`, and ignores `wrangler.jsonc` and `open-next.config.ts`.

Note: this branch also bumps `next` 16.2.6 -> 16.4.6 (approved). The current
OpenNext release only supports Next >= 16.4.5 (older 16.x releases are below
its security floor). It is a plain Next.js version bump within Next 16, not a
move to vinext or any other framework: the app is still Next.js, built with
`next build` on Vercel and with OpenNext on Cloudflare. Vercel will build the
same version once this branch is merged.

Plan: **Workers Paid** (10 MB Worker size limit, no 10 ms CPU cap).

## Dashboard setup (Workers & Pages > Create > Import a repository)

| Setting                              | Value                                                                                          |
| ------------------------------------ | ---------------------------------------------------------------------------------------------- |
| Repository                           | `AndersonDesign1/Flik`                                                                         |
| Production branch                    | `main` (or `cloudflare-migration` until merged)                                                |
| Root directory                       | `apps/web`                                                                                     |
| Build command                        | `cd ../.. && bun install --frozen-lockfile && cd apps/web && bunx opennextjs-cloudflare build` |
| Deploy command                       | `bunx opennextjs-cloudflare deploy`                                                            |
| Non-production branch deploy command | `bunx opennextjs-cloudflare upload`                                                            |
| Worker name                          | `flik` (must match `name` in `wrangler.jsonc`)                                                 |

**Build variables** (Settings > Build > Variables and secrets). The
`NEXT_PUBLIC_*` values are inlined at build time, so they must be here:

- `BUN_VERSION` = `1.3.10`
- `NODE_VERSION` = `22`
- `NEXT_PUBLIC_CONVEX_URL`
- `NEXT_PUBLIC_CONVEX_SITE_URL`

**Runtime variables** (Worker > Settings > Variables and Secrets). Copy values
from the Vercel project:

- `NEXT_PUBLIC_CONVEX_URL`, `NEXT_PUBLIC_CONVEX_SITE_URL` (read again by the
  server at runtime in `src/lib/auth-server.ts`)

**Convex deployment env (unchanged, lives in the Convex dashboard, not
Cloudflare):** `BETTER_AUTH_URL`, `BETTER_AUTH_ADMIN_USER_IDS`,
`RESEND_API_KEY`, `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`,
`GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET`. Only change `BETTER_AUTH_URL`
(and the OAuth redirect URIs in Google / GitHub) if the site moves off
`https://flikapp.xyz`. Auth will reject requests from a `*.workers.dev` URL
unless that origin is trusted, so test sign-in on the real domain.

## Pull request previews

With Worker Previews on, the Preview command is `bunx wrangler preview`. It
needs the `previews` block in `wrangler.jsonc`, and it stops without one.

Previews don't use the production settings. Add the build variables above
(`BUN_VERSION`, `NODE_VERSION` and both `NEXT_PUBLIC_CONVEX_*` values) to the
preview settings too, or `next build` fails on `/api/auth/[...all]`. Previews
share whichever Convex deployment those values point to, and their URLs are
public unless Cloudflare Access protects them.

## Custom domain

Worker > Settings > Domains & Routes > Add > Custom domain: `flikapp.xyz`
(and `www.flikapp.xyz` if used). The zone must be on Cloudflare DNS.

## What's configured

- `wrangler.jsonc`: `nodejs_compat` + `global_fetch_strictly_public`, static
  assets from `.open-next/assets`, and an `IMAGES` binding so `next/image`
  is optimised by Cloudflare Images (free tier: 5,000 unique transformations
  a month; set `images.unoptimized` in `next.config.ts` if you'd rather not).
- `open-next.config.ts`: no incremental cache (none, not KV). The build has no ISR routes
  (every page is static or dynamic), so nothing needs R2/KV. If a route
  starts using ISR, add the R2 incremental cache per
  https://opennext.js.org/cloudflare/caching.
- **No Workers KV anywhere.** With `defineCloudflareConfig({})` OpenNext's
  incremental cache, tag cache and revalidation queue all default to its
  no-op "dummy" implementations, so no KV, R2 or Durable Object bindings are
  needed. Auth sessions live in Convex (Better Auth), not on Cloudflare. If
  ISR is ever needed, use the R2 incremental cache, not the KV one.
- `package.json` scripts: `build:cloudflare`, `preview:cloudflare`,
  `deploy:cloudflare`.

## Caveats

- `src/proxy.ts` (Next 16 Proxy) runs in the Node.js runtime. OpenNext marks
  Node middleware on Cloudflare as experimental. Locally it worked (auth
  redirects and `/admin` -> `/staff` rewrites behave as on Vercel), but
  watch it after the first deploy.
- Bundle is ~2.5 MB gzipped, well within the Workers Paid 10 MB limit.

## Local check

```sh
NEXT_PUBLIC_CONVEX_URL=... NEXT_PUBLIC_CONVEX_SITE_URL=... bun run preview:cloudflare
bunx wrangler deploy --dry-run   # bundle size
```

- `public/_headers` lets browsers cache the hashed `/_next/static/*` files for a year, as Vercel did.
