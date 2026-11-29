// OpenNext config for the Cloudflare Workers deploy (see CLOUDFLARE.md).
// Only read by `opennextjs-cloudflare`; `next build` on Vercel ignores it.
//
// No incremental cache override: every route is either fully static or
// dynamic (no ISR), so there is nothing to persist in R2/KV yet. If a page
// starts using ISR / `revalidate` with static output, add the R2 cache:
// https://opennext.js.org/cloudflare/caching
import { defineCloudflareConfig } from "@opennextjs/cloudflare";

export default defineCloudflareConfig({});
