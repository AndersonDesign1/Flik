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
- `convex/test/payments.test.ts`, `convex/lib/fees.test.ts` and `convex/lib/bachs.test.ts`: checkout rules, webhook handling (repeats, wrong amounts, unknown orders), who can download a file, fees and webhook signatures
- `src/proxy.test.ts` and `src/lib/auth-permissions.test.ts`: login redirects, and what staff can do through Better Auth

GitHub Actions (`.github/workflows/ci.yml`) runs the typechecks and tests on every pull request and push to `main`. It also lints the files a pull request changes. The rest of the repo still has older lint errors, so CI doesn't lint every file yet.

`convex/test/harness.utils.ts` sets up the backend and lets a test pick the signed-in user with `signInAs`. When you add a mutation that checks who the caller is, add a test that a caller without access is refused.

## Payments (Bachs)

Checkout runs on [Bachs](https://docs.bachs.io) Connect, in sandbox (test) mode. Each order is a destination charge: the buyer pays on a Bachs page, the seller's connected account gets the money, and Flik keeps its fee. The code is in `apps/web/convex/payments.ts` and `apps/web/convex/lib/bachs.ts`.

There are no plans and no monthly fee. Flik takes 10% + $0.50 of each paid sale, 9% + $0.50 once a store has sold $1,000 in the last 30 days, and 8% + $0.50 at $5,000. The $0.50 is 0.50 of the sale’s own currency on card sales in pounds, euros and Canadian or Australian dollars; the $1,000 and $5,000 stay in US dollars. Card processing is included, and free products have no fee. The numbers live in `apps/web/convex/lib/fees.ts`, which checkout and the billing page read. On naira sales it takes 5% + ₦100, or 5% alone under ₦2,500, then 4% from ₦1,000,000 in 30 days and 3.5% from ₦5,000,000. Mobile money sales pay 7%, then 6.5% and 6%. Naira counts its own sales; every other currency counts together in dollars, at the rough rates in that file, because it all reaches the seller in dollars. `src/lib/fee-words.ts` puts the numbers into sentences for the help article and the pricing answers.

How a purchase works:

1. `/checkout` calls `startCheckout`. It saves a pending order, using prices from the database and never from the browser, then creates the Bachs checkout and sends the buyer there.
2. Bachs calls `POST /bachs/webhook` on the Convex site URL. `convex/http.ts` checks the signature, then `handleBachsEvent` marks the order paid once the amount and currency match, and adds the products to the buyer's library. Each event is handled once.
3. Bachs sends the buyer back to `/order/success`. That page also asks Bachs for the checkout status, in case the webhook is late.

Products can have their own price in naira and 13 other currencies beside the dollar one. `CURRENCY_RULES` in `apps/web/convex/lib/fees.ts` lists them with how each is paid, its limits and a rough dollar rate. A naira order takes only Nigerian cards, bank transfer and OPay; cedis, shillings, francs and kwacha take only that currency's mobile money; pounds, euros and Canadian, Australian and US dollars take only cards in that currency. That way the amount Bachs reports always matches the order. Visitors start in their country's currency (Cloudflare's `cf-ipcountry` header, mapped in `src/lib/currency.ts`) and can switch; a product without a price in it sells in dollars. Bachs holds only dollars and naira, so everything else is turned into dollars before it reaches the seller. For naira to stay naira, turn on the naira balance on Flik's own Bachs account, under Balance currencies in the withdrawal settings; sellers' accounts are switched on when they open their bank page, or by their first naira checkout, which doesn't open if Bachs refuses.

Sellers add their bank on `/dashboard/payouts`, which creates their Bachs connected account (Nigeria only for now). A store without one can still give away free products, but can't take payments.

Set these on each Convex deployment (`bunx convex env set NAME value`):

| Variable | What it is |
| --- | --- |
| `BACHS_API_KEY` | Secret key from the Bachs dashboard (`sk_sandbox_…` for test mode) |
| `BACHS_WEBHOOK_SECRET` | Signing secret of the webhook endpoint below |
| `BACHS_API_BASE` | Optional. Defaults to `https://sandbox-api.bachs.io`; set `https://api.bachs.io` to go live |
| `SITE_URL` | Public address of the web app. Bachs sends buyers back here |

In the Bachs dashboard, add a webhook endpoint at `https://<deployment>.convex.site/bachs/webhook` with at least the `checkout.completed` event, and copy its signing secret into `BACHS_WEBHOOK_SECRET`. Set its event source to **All** (`event_source: "all"`). Flik takes payments as the platform, so `checkout.completed` is a platform event: an endpoint set to **Connect** only hears about sellers' accounts and never learns that an order was paid.

Current setup (Bachs sandbox account):

| Convex deployment | Webhook endpoint | Status |
| --- | --- | --- |
| Dev, `tough-bullfrog-76` | `https://tough-bullfrog-76.convex.site/bachs/webhook` | Live. A test purchase was paid and delivered end to end |
| Production, `peaceful-capybara-929` | `https://peaceful-capybara-929.convex.site/bachs/webhook` | Live. A test purchase on flikapp.xyz was paid, delivered and downloaded end to end |

To check a deployment's webhook route, send it an unsigned request. It should answer `400`; a `404` means the payments code isn't deployed there yet:

```bash
curl -s -o /dev/null -w '%{http_code}\n' -X POST https://<deployment>.convex.site/bachs/webhook -d '{}'
```

Bachs refuses `localhost` return addresses. To try checkout locally, set `SITE_URL` to a public tunnel to your dev server (or to the deployed site, then open `/order/success?order=<id>` on localhost yourself). Pay with test card `4242 4242 4242 4242`, any future date and any CVC.

## Design system

UI rules, tokens and component guidelines live in [`docs/design-system`](docs/design-system/README.md). Run the app and open `/design` to see the tokens and components live in light and dark.

## License

MIT
