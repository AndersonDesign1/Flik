# Feature backlog

Features the marketing copy describes but the code doesn't build yet, and claims we removed from the site until they're real. Each entry says what it is, where it stands today, what it takes to build, and the copy to put back once it ships.

Status as of December 2026. Flik is a showcase project: accounts, roles, stores and products are real (Convex + Better Auth). Payments, orders and payouts are simulated, and the analytics, customers and payouts screens read demo JSON from `src/data`.

**Status tags:** [removed] taken off the site · [on site] still described on the site, not built · [needed] never claimed, needed first

## Foundation: everything else depends on these

### 1. Real checkout and payments [needed]

- **Today:** `app/(storefront)/checkout/page.tsx` waits 2 seconds, empties the cart and shows the success page. A banner tells visitors that no payment is taken.
- **Build:** Stripe Connect (Express accounts for creators), a Checkout Session or Payment Element per order, a webhook in `convex/http.ts` that creates the order. Flik's fee is the `application_fee_amount`.
- **Unlocks:** orders, payouts, fees, tax, fraud checks, local currencies.
- **Copy:** remove the demo banner at checkout and the "Payments are simulated" line in the footer.

### 2. Orders and the customer library [needed]

- **Today:** no `orders` table. The purchases and library pages use demo data.
- **Build:**
  - an `orders` table: customer, store, items, amounts, fee, status;
  - signed, expiring download links from Convex storage;
  - library access for buyers;
  - refunds through Stripe, following each creator's refund policy.
- **Copy:** the FAQ already describes refunds ("When you approve a refund, Flik returns the money to your customer for you").

### 3. Plans, fees and the Pro trial [on site]

- **On the site:** Starter $0 + 7% per sale, Pro $29/month + 5%, Business $79/month + 3%. Pro has a 1-month free trial that needs a card.
- **Today:** no subscription billing. The billing page shows demo invoices.
- **Build:**
  - Stripe Billing subscriptions for Pro and Business;
  - a 30-day trial with the card collected upfront;
  - each store's plan stored in Convex;
  - the fee rate read from the plan when the order is created.
- **Note:** the admin dashboard labels used to say "10% take". They now describe fees as 3–7% by plan.

## Money

### 4. Payouts and Flik-Speed [on site]

- **On the site:** standard payouts in 3–5 business days. Flik-Speed payouts within 24 hours on Pro and Business.
- **Today:** none. The settings page shows a demo daily/weekly/monthly schedule with a $100 minimum, which the marketing pages don't mention.
- **Build:**
  - Stripe Connect payouts on the default schedule;
  - Flik-Speed via Stripe Instant Payouts, only for eligible accounts (it costs a fee, so decide whether Flik absorbs it or passes it on);
  - a real payout schedule in settings;
  - a decision on whether to keep the $100 minimum. If we keep it, add it to the pricing FAQ.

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

### 8. Custom domains [on site] (Pro and Business)

- **Today:** stores live at `/store/[slug]` only.
- **Build:** Cloudflare for SaaS custom hostnames (Flik already runs on Cloudflare Workers): domain verification, TLS, and a hostname-to-store lookup in middleware.

### 9. Themes and branding [on site]

- **On the site:** "Your logo, colours and themes" (Pro) and "No Flik branding" (Business).
- **Build:** store-level logo, accent colour and layout choice saved in `stores`, applied with CSS variables from the design system. A "Made with Flik" badge that Business can hide.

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

## Growth (Pro and Business plan features)

All [on site], listed on the pricing page and comparison table:

| Feature                   | Build notes                                                                                                         |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Discount codes            | `discounts` table; percentage or fixed; usage limits; applied as a Stripe coupon or at order time                   |
| Affiliate links           | Referral code on the store URL, a cookie, commission per order, affiliate payouts (Stripe Connect transfers)        |
| Abandoned cart emails     | Save the cart with an email at checkout start; a scheduled Convex function sends one Resend email after a few hours |
| Email marketing           | Customer list with opt-in; broadcasts through Resend; unsubscribe link                                              |
| Upsells                   | One related product offered at checkout                                                                             |
| Bundles                   | A product made of other products, at its own price                                                                  |
| Analytics with CSV export | Real page views (a lightweight `events` table or a third-party tool) and sales from orders; replace the demo JSON   |

## Business plan

All [on site]:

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
| SSO and SAML                                                                                                  | Business plan                            | There's a team feature to sign into (see team members)                                                                                        |
| Dedicated account manager, "24/7 dedicated" support                                                           | Business plan, comparison table          | There's someone to do it                                                                                                                      |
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
2. Plans, trial and fees (3), then standard payouts (4).
3. Tax (5) and fraud checks (7). These mostly come with Stripe.
4. Physical products (10).
5. Custom domains and themes (8, 9).
6. Growth features, starting with discount codes and real analytics.
7. Real proof, once there are real creators.
