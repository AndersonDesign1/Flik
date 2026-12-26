# Feature backlog

Features the marketing copy describes but the code doesn't build yet, and claims we removed from the site until they're real. Each entry says what it is, where it stands today, what it takes to build, and the copy to put back once it ships.

Status as of December 2026. Flik is a showcase project: accounts, roles, stores and products are real (Convex + Better Auth). Checkout, orders and the library are real, on Bachs in test mode (see 1 and 2). Seller payout history and the analytics, customers and payouts screens read demo JSON from `src/data`.

**Status tags:** [removed] taken off the site · [on site] still described on the site, not built · [needed] never claimed, needed first

## Foundation: everything else depends on these

### 1. Real checkout and payments [on site, test mode]

- **Done:** Bachs Connect destination charges (`convex/payments.ts`). The buyer pays Flik on Bachs' hosted checkout; Flik keeps its fee (`platform_fee`, 10% + $0.50, less as a store sells more; see 3) and Bachs moves the seller's share to their connected account at settlement. Sellers connect from **Dashboard → Payouts**, which opens Bachs' hosted bank page. `checkout.completed` webhooks (`/bachs/webhook` in `convex/http.ts`) are signature-checked and de-duplicated, and mark the order paid. Free products skip Bachs.
- **Next:**
  - one store per checkout for now: a mixed cart needs a platform charge plus `POST /v1/transfers` per seller (see Bachs' "Money fields" doc);
  - prices are USD only; naira prices come first (see 3), then other currencies (GHS, KES…), so local buyers aren't charged foreign-card fees;
  - refunds (take the seller's share back with a transfer to self, then refund the charge);
  - sellers outside Nigeria: the connected account is created with `country: "NG"`;
  - the Bachs page shows the order id, not product names: create matching Bachs products (`POST /v1/products`) to show names;
  - product pages under `/p/`, search, categories and discover still use demo data, so only `/products/<id>` pages can be bought; checkout turns away demo items with a clear message;
  - go live: `sk_live_` key, `BACHS_API_BASE=https://api.bachs.io`, and a live webhook endpoint.
- **Copy:** the footer and checkout say payments run in Bachs test mode. Remove both when live keys are in.

### 2. Orders and the customer library [on site]

- **Done:** `orders` and `purchases` tables. A paid order adds its products to the buyer's library (`/account/library`), which downloads files only for owners (`getMyDownloadUrl`). Product sales counts go up on payment.
- **Next:**
  - the purchases page and the seller's orders and customers screens still read demo data;
  - download links are Convex storage URLs (unguessable, not expiring); make them expire if files need tighter control;
  - refunds, following each creator's refund policy.
- **Copy:** the FAQ already describes refunds ("When you approve a refund, Flik returns the money to your customer for you"). That stays true only once refunds ship.

### 3. One fee, no plans [on site]

- **Done:** no plans, no monthly fee and no trial. Every store gets every feature.
  - The fee is 10% + $0.50 per paid sale. It's 9% + $0.50 once the store has sold $1,000 in the last 30 days, and 8% + $0.50 at $5,000. If sales slow down, it goes back up.
  - Card processing is included. Free products have no fee.
  - The numbers live in `convex/lib/fees.ts`. Checkout and the billing page read them from there. Some copy writes them out, such as the help article and the pricing answers, so check it when a number changes.
- **Why:** Bachs bills Flik 6.5% + $0.43 for a card issued outside the US. The old 7%, 5% and 3% lost money on most of those sales.
- **Next, prices:**
  - naira prices, with a fee of 5% + ₦100 (the next PR);
  - prices per country;
  - a 10% fee on sales that Flik's own Browse page brings in.
- **Next, limits:** none of these is built. They keep the cost of a store that isn't selling low.
  - a storage limit per store;
  - a monthly AI allowance;
  - a limit on free downloads.
- **Next, optional extras:** a store that's selling can choose to pay for more storage or AI, by what it uses. It stays off until the store turns it on.
- **Copy:** the pricing page lists the AI allowance and the extras as coming later. Add the real limits there before they apply.

## Money

### 4. Payouts [on site]

- **On the site:** payouts in 3 to 5 business days, for everyone. The paid 24 hour payouts (Flik-Speed) are gone from the site.
- **Today:** sellers connect their bank through Bachs, which settles their share to their connected account (see 1). The payout history is demo data.
- **Build:**
  - real payout history from Bachs;
  - a check that live payouts arrive in 3 to 5 business days. If they don't, change the copy.

### 5. Sales tax and VAT [on site]

- **On the site:** "Sales tax and VAT worked out at checkout".
- **Build:** Stripe Tax on Checkout Sessions, or a merchant-of-record setup. Decide who is liable. The copy only says tax is worked out; if Flik files and remits it too, say so.

### 6. Local currencies and selling worldwide [removed] / [on site]

- **Removed:** "195+ countries", "135+ currencies", "Accept payments from 195+ countries with automatic currency conversion".
- **Still on the site:** "Prices shown in your customer's currency", "Checkout in your customer's language".
- **Build:** Stripe Adaptive Pricing or multi-currency prices, and localised Checkout (Stripe supports this).
- **Copy to restore:** "Sell in [N] currencies to customers in [N] countries", using the numbers Stripe actually supports for Flik's account at launch.

### 7. Fraud checks [on site]

- **On the site:** "Fraud checks on every order".
- **Build:** Stripe Radar comes with Stripe payments. Show the risk level on the order page, and hold file delivery on high-risk orders.

## Store

### 8. Custom domains [on site]

- **On the site:** planned, for every store.
- **Today:** stores live at `/store/[slug]` only.
- **Build:** Cloudflare for SaaS custom hostnames (Flik already runs on Cloudflare Workers): domain verification, TLS, and a hostname-to-store lookup in middleware.

### 9. Themes and branding [on site]

- **On the site:** "Your logo, colours and themes" and "No Flik branding", both for every store.
- **Layouts:** `/your-store` lets anyone try four layouts (`StoreLayout`), and says every store has them. No real store saves a theme or a layout yet, so this comes first. The page marks the AI layout helper as planned.
- **Build:** store-level logo, accent colour and layout choice saved in `stores`, applied with CSS variables from the design system. A "Made with Flik" badge that any store can hide.

### 10. Physical products [on site]

- **Decided:** digital first, physical too. The tagline stays digital.
- **Build:**
  - product type `digital | physical`;
  - stock count;
  - shipping address at checkout;
  - shipping rates per store (flat-rate first);
  - order status: paid → shipped → delivered, with a tracking link;
  - the help centre's shipping and inventory articles.
- **Later:** in-person or offline selling (a card reader, Stripe Terminal) is out of scope for now.

## Growth

Planned for every store. The pricing page lists some of these as coming later:

| Feature                   | Build notes                                                                                                         |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Discount codes            | `discounts` table; percentage or fixed; usage limits; applied as a Stripe coupon or at order time                   |
| Affiliate links           | Referral code on the store URL, a cookie, commission per order, affiliate payouts (Stripe Connect transfers)        |
| Abandoned cart emails     | Save the cart with an email at checkout start; a scheduled Convex function sends one Resend email after a few hours |
| Email marketing           | Customer list with opt-in; broadcasts through Resend; unsubscribe link                                              |
| Upsells                   | One related product offered at checkout                                                                             |
| Bundles                   | A product made of other products, at its own price                                                                  |
| Analytics with CSV export | Real page views (a lightweight `events` table or a third-party tool) and sales from orders; replace the demo JSON   |

## Teams and developers

Planned for every store, all [on site]:

| Feature          | Build notes                                                                                        |
| ---------------- | -------------------------------------------------------------------------------------------------- |
| Team members     | Store membership table with roles; the role code in `convex/lib/roles.ts` is a starting point      |
| API and webhooks | API keys per store; REST endpoints in `convex/http.ts`; signed webhooks for sale and payout events |
| Audit log        | Append-only `audit_events` table written by mutations                                              |

## Removed from the site

Bring these back only when they're true.

| Claim                                                                                                         | Where it was                             | Bring back when                                                                                                                               |
| ------------------------------------------------------------------------------------------------------------- | ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| AI-powered insights ("Our AI analyzes your data and suggests the best strategies")                            | Feature grid, features page              | A real feature ships, e.g. a weekly summary that names the top product and the traffic source that converts. Describe what it does, not "AI". |
| SSO and SAML                                                                                                  | Old Business plan                        | There's a team feature to sign into (see team members)                                                                                        |
| Dedicated account manager, "24/7 dedicated" support                                                           | Old Business plan, comparison table      | There's someone to do it                                                                                                                      |
| $50M+ paid, 100K+ creators, 2M+ products sold, 99.9% uptime                                                   | Hero stats                               | Real numbers exist. Pull them from Convex, not hard-coded.                                                                                    |
| "Join 100,000+ creators"                                                                                      | Final CTA                                | Same as above                                                                                                                                 |
| "Trusted by creators at OpenAI, Linear, Figma, Vercel, Notion, Stripe"                                        | Hero logo strip                          | Named people at those companies sell on Flik and agree to be shown                                                                            |
| Three 5-star testimonials (Michael Lee, Sarah Chen, James Wilson)                                             | Landing page                             | Real creators give a quote and permission. Replaced by "Who it's for".                                                                        |
| Integrations wall (Stripe, PayPal, Shopify, Webflow, WordPress, Framer, Squarespace…)                         | Features page                            | Each integration exists (an embed, plugin or API connection)                                                                                  |
| Demo video                                                                                                    | How it works (was a visible placeholder) | The video is recorded; for now it shows a dashboard image                                                                                     |
| "Talk to sales" / "Contact our sales team"                                                                    | Final CTA, pricing                       | A real contact page or address exists (`/contact` 404s today)                                                                                 |
| Company, Resources and Legal footer links (About, Blog, Careers, Help, Docs, Guides, Privacy, Terms, Cookies) | Footer                                   | The pages exist. **Privacy and Terms are required before real payments.**                                                                     |
| Twitter and GitHub icons                                                                                      | Footer                                   | Real profile URLs                                                                                                                             |

## Suggested order

1. Payments, orders and download links (1, 2). This turns the demo into a working shop.
2. Naira prices, then limits and optional extras (3), and real payout history (4).
3. Tax (5) and fraud checks (7). These mostly come with Stripe.
4. Physical products (10).
5. Custom domains and themes (8, 9).
6. Growth features, starting with discount codes and real analytics.
7. Real proof, once there are real creators.
