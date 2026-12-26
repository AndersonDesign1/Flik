# Voice and content

How Flik writes, everywhere: marketing pages, the dashboard, errors, emails. Read this with the visual rules in [README.md](./README.md).

## The short version

**Flik sounds like a sharp friend who has sold online before: plain, quick, honest about money, and on the creator's side.**

- Say the number. Fees, payout times and limits are stated exactly, once, and the same everywhere.
- Talk to one creator. "You" is the person selling; "we" is Flik, and only when Flik does the work.
- Fast, not hyped. Short sentences, specific verbs, no superlatives.
- The creator is the hero. Celebrate their sale, not our platform.

The tagline stays: **Sell your digital products in a Flik.** "In a Flik" is our one pun. Use it at most once per page.

## What we learned from others

We studied Shopify (including its public content guidelines), Kit, Gumroad, Lemon Squeezy, Stan Store and Stripe in December 2026.

| Brand         | What to take                                                                                                                                                                                                        | What to leave                                                                                      |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Shopify       | "Business casual" voice: plain-spoken, not pretentious, not overly playful. Sentence case. One exclamation mark per page at most. Errors say what is wrong and how to fix it. Each plan has a "For [who]" line.     | AI and enterprise language. Gags like "Your brand has entered the chat" used repeatedly.           |
| Kit           | Outcome-first headings built on a contrast ("Automate your emails, not your relationships"). Plain money words: earn, revenue. A reassurance line under every CTA ("No credit card required. Migration included."). | Email-marketing jargon. Its one title-case pricing headline.                                       |
| Gumroad       | The clearest fees: "no monthly fee", then the exact number, then when it changes. A small, concrete hero ("Go from 0 to $1"). Proof from named creators with a niche and a result.                                  | Filler like "It's that easy." Vague headings ("Unlimited possibilities").                          |
| Lemon Squeezy | "One simple transaction fee", plus an honest note on edge cases. Names the pain it removes (tax and VAT).                                                                                                           | Stacked idioms ("selling like hotcakes, we've got your back").                                     |
| Stan Store    | Short verb-led feature triplets ("Find what to sell / Build it in minutes / Know what's working").                                                                                                                  | Emoji in headings, superlatives, Title Case, follower counts as proof, "0%" without the trade-off. |
| Stripe        | Discipline: sentence case, imperative CTAs, benefit-pair headings ("Less fraud, more revenue"), footnoted numbers.                                                                                                  | The abstract "infrastructure" register.                                                            |

Note: Lemon Squeezy is winding down (no new sign-ups; closing in 2027). Its creators are looking for a new home, and a plain, honest fee page is what they will compare.

## Rules

### Casing and punctuation

- **Sentence case** for everything: headings, buttons, nav, tabs, page titles, email subjects. "Create product", not "Create Product". Proper nouns keep their capitals (Flik, Stripe, Apple Pay).
- Page titles: `Pricing · Flik`, `Reset your password · Flik`.
- No periods on buttons, labels, headings or single-sentence helper text. Use periods in body copy and multi-sentence messages.
- **No exclamation marks** in the product UI. Marketing pages get one at most per page, and usually none.
- No emoji, in product, email or marketing (the footer heart included).
- Use contractions: you're, it's, we'll, don't.
- Numerals for numbers ("3 products", "5 days"). Money always has a currency sign; in the product it has 2 decimals ("$29.00"). On marketing pages round when it reads better ("$1,000"), but never round the fee: it's "$0.50".
- Em dashes without spaces, and rarely. Prefer two sentences.

### Words

One name per thing. Use the left column; never the right.

| Use                                                | Not                                                                 |
| -------------------------------------------------- | ------------------------------------------------------------------- |
| creator (marketing), you (product)                 | seller, merchant, user, "limitless creators"                        |
| customer                                           | buyer, client, fan (in product UI)                                  |
| product                                            | item, goods, asset, offer                                           |
| store                                              | storefront, shop, seller workspace                                  |
| dashboard                                          | workspace, admin, back office                                       |
| payout                                             | withdrawal, transfer                                                |
| fee                                                | take, take rate, commission                                         |
| Log in / Log out                                   | Sign in, Sign In, Login                                             |
| Sign up (the action), Start selling (the main CTA) | Get Started, Get started free, Get started for free, Create Account |
| Cover image                                        | Cover                                                               |
| Compare-at price → "Original price"                | Compare-at price                                                    |

Avoid these words: powerful, premium, beautiful (describe what it does instead), seamless, intuitive, lightning-fast, robust, scale (as a verb in marketing), "everything you need", journey, unlock, elevate, supercharge, transform, peace of mind, with confidence. If a sentence still works without the adjective, cut it.

### Claims and proof

- **Only state what is true today and can be checked.** No made-up stats, logos or testimonials. A real "12 creators sold their first product this week" beats a fake "$50M+".
- Every number has a label. A number that comes from a study or a time window says so ("in November 2026").
- Proof is a named creator, what they sell, and one concrete result, with their permission. Never "Trusted by creators at OpenAI…" unless those people actually sell on Flik and agreed to be named.
- Don't name competitors in testimonials or comparisons unless we can back the claim.

### Money: fees and payouts

Fees are the first thing a creator checks. Write them the same way everywhere, with one source of truth: `apps/web/convex/lib/fees.ts` (see _Facts the copy uses_).

1. Lead with the trade-off in one line: what is free and what is not.
2. Give the exact fee, then when it drops.
3. Say what it covers (card processing? tax? delivery?) and what costs extra.
4. Say when money arrives, with the real schedule.

Example:

> **No monthly fee. We only earn when you do.**
> 10% + $0.50 per sale. That drops to 9% + $0.50 once you've sold $1,000 in the last 30 days, and 8% + $0.50 at $5,000. Card processing is included. Free products have no fee. Payouts reach your bank in 3 to 5 business days.

For the falling fee, say "The more you sell, the less we take."

Say "No monthly fee" with the fee per sale close by, so Flik never sounds free. The first time a page states the fee, write all of it: "10% + $0.50", not "10%". Never say "instant" or "24 hour" payouts, and never name a plan, because there are none.

Storage limits, a monthly AI allowance and a limit on free downloads are planned. Don't promise unlimited storage, AI or downloads. Paid extras aren't built yet, so say so if you mention them.

### Product microcopy

| Moment         | Pattern                                              | Example                                                                                                                 |
| -------------- | ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Button         | Verb + object                                        | "Create product", "Save draft", "Publish", "Delete product"                                                             |
| Success toast  | What happened, past tense, no "successfully", no "!" | "Product published", "Draft saved"                                                                                      |
| Error          | What went wrong + what to do                         | "We couldn't save your product. Check your connection and try again."                                                   |
| Validation     | The rule, plainly                                    | "Price must be at least $1.00"                                                                                          |
| Empty state    | What goes here + the first action                    | "No products yet. Add your first product to open your store." + **Add product**                                         |
| Confirm dialog | Question title, consequence body, specific button    | "Delete Brand Starter Kit?" / "Its files and sales history will be removed. This can't be undone." / **Delete product** |
| Celebration    | About the creator, calm                              | "Your first sale. $29.00 from Notion Planner."                                                                          |

Errors never blame the person, never say "An unexpected error occurred" alone, and never use "Failed to…" as the whole message. "We couldn't…" + next step.

### Email

- Subject = what's inside: "Your Flik code: 482913", "Reset your Flik password".
- Start with the point, not "Hi there". Use the name when we have it.
- One action, one button. Say how long a link or code lasts.
- Sign off as "— The Flik team". Keep the legal footer.

## Rewrites

Before → after for the copy that matters most. These are the first proposals; the shipped copy follows _Facts the copy uses_ below.

### Landing

| Where                      | Now                                                                                                                                         | Proposed                                                                                                                                                  |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hero badge                 | New · Instant payouts now available                                                                                                         | New · No plans. Every store gets every feature                                                                                                            |
| Hero headline              | Sell your digital products in a Flik.                                                                                                       | **Keep.**                                                                                                                                                 |
| Hero subhead               | A simplified platform designed to help you launch your store before your coffee gets cold.                                                  | Templates, courses, presets, ebooks. Set up your store before your coffee gets cold, and get paid when someone buys.                                      |
| Hero CTAs                  | Launch your store / How Flik works                                                                                                          | Start selling / See how it works                                                                                                                          |
| Under the CTA              | (none)                                                                                                                                      | No monthly fee. No card needed. 10% + $0.50 per sale.                                                                                                     |
| Stats band                 | $50M+ paid · 100K+ creators · 2M+ products sold · 99.9% uptime                                                                              | Remove until real. Replace with three facts we control: "No monthly fee" · "10% + $0.50 per sale" · "Paid in 3 to 5 business days"                        |
| Logo strip                 | Trusted by creators at OpenAI, Linear, Figma…                                                                                               | Remove. Bring back with real creators who agree to be named.                                                                                              |
| Features heading           | Everything you need to sell                                                                                                                 | Sell what you make, not what you manage                                                                                                                   |
| Features sub               | From checkout to delivery, we handle the technical stuff so you can focus on creating.                                                      | We handle checkout, delivery and tax. You keep making things.                                                                                             |
| Feature cards              | Flik-Speed Payouts · Beautiful Dashboard · Sell Globally · Digital Delivery · Advanced Analytics · Fraud Protection                         | Paid in 3 to 5 business days · See every sale · Sell in [135+] currencies · Files delivered instantly · Know what's selling · Fraud checks on every order |
| "AI-Powered Insights" tile | Our AI analyzes your data and suggests the best strategies.                                                                                 | Remove unless the feature ships.                                                                                                                          |
| Testimonials               | Three invented quotes with 5 stars                                                                                                          | Remove. Later: "Made on Flik" with real creators, what they sell and one result.                                                                          |
| FAQ sub                    | Everything you need to know about selling with Flik.                                                                                        | The questions creators ask before their first sale.                                                                                                       |
| Final CTA                  | Ready to start selling? / Launch your digital product business today. No technical skills required, no upfront costs, no complicated setup. | Your first sale is closer than you think. / Add a product, share your link, get paid. Free to start.                                                      |
| Final CTA pill             | Join 100,000+ creators                                                                                                                      | Remove until real.                                                                                                                                        |
| Final CTA benefits         | No monthly fees · 5% transaction fee only · Instant payouts · Free forever starter plan                                                     | No monthly fee · 10% + $0.50 per sale · Payouts in 3 to 5 business days                                                                                   |
| Footer                     | Made with ❤️ for creators everywhere                                                                                                        | Made for people who make things.                                                                                                                          |

### Features, how it works, pricing

| Where            | Now                                                                                      | Proposed                                                                                                                         |
| ---------------- | ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Features H1      | Everything you need to scale fast.                                                       | Sell more. Manage less.                                                                                                          |
| Features sub     | We've built Flik to be the fastest, most intuitive platform…                             | Checkout, delivery, tax and payouts, handled. Here's what every store gets.                                                      |
| Payments section | Unified Payments / Revenue that arrives in a Flik.                                       | Payments / Money in your bank in 3 to 5 business days.                                                                           |
| Global section   | Sell to anyone, anywhere on Earth.                                                       | Sell to customers in [135+] currencies.                                                                                          |
| Creator section  | Built for the modern digital creator. / Your products deserve a premium home.            | A store that looks like you. / Add your logo, colours and domain. No code.                                                       |
| How it works H1  | From idea to income. Just like that.                                                     | From file to first sale in three steps.                                                                                          |
| Step 3           | Start selling in a Flik                                                                  | Share your link and get paid                                                                                                     |
| Proof line       | The fastest path to your first $1,000 online.                                            | Built for your first $1,000, and your next.                                                                                      |
| Demo video       | "Demo Video Placeholder"                                                                 | Remove until the video exists.                                                                                                   |
| Pricing H1       | Simple pricing for limitless creators.                                                   | Pay when you sell.                                                                                                               |
| Pricing sub      | Scale from your first sale to your first million without the complexity. No hidden fees. | No monthly fee. We only earn when you do.                                                                                        |
| Plan tags        | Perfect for new creators…                                                                | Remove. There are no plans. Name the fee levels by sales: From your first sale · From $1,000 in 30 days · From $5,000 in 30 days |
| Plan CTAs        | Start Selling for Free · Start 14-day Free Trial · Scale Your Business                   | Start selling                                                                                                                    |
| Custom deals     | Contact Our Sales Team                                                                   | Talk to us                                                                                                                       |
| FAQ answers      | "Yes! Pro and Business plans…"                                                           | "Yes, on every store." If it isn't built: "Not yet. We're building it for every store."                                          |

### Product and email

| Where               | Now                                                                                              | Proposed                                                                                                                     |
| ------------------- | ------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| Sign up             | Create an account / Start your journey with Flik / Create Account                                | Create your account / Start selling in minutes. / Sign up                                                                    |
| Log in              | Sign in to your account to continue / Sign In                                                    | Log in to your store / Log in                                                                                                |
| Toasts              | Signed in successfully! · Profile updated! · Account created! Check your email…                  | (no toast on log in) · Profile saved · Check your email for a 6-digit code                                                   |
| Generic error       | An unexpected error occurred · Failed to create store                                            | Something went wrong on our side. Try again in a moment. · We couldn't create your store. Try a different name or try again. |
| Start selling       | Start Selling on Flik / Create Store & Continue / Open Seller Workspace                          | Open your store / Create store / Go to your dashboard                                                                        |
| Delete dialog       | This action cannot be undone. This will permanently delete the product and all associated files. | Its files and sales history will be removed. This can't be undone.                                                           |
| Empty notifications | You're all caught up! No unread notifications.                                                   | You're all caught up.                                                                                                        |
| OTP email           | Verification Code / Enter the following code to verify your identity:                            | Your Flik code: 482913 / Enter this code to log in. It expires in 10 minutes.                                                |
| Verify email        | Thanks for signing up for Flik! Please verify your email address by clicking the button below.   | Confirm your email to start selling.                                                                                         |

## Problems found in the current copy

From a full read of `apps/web/src` and `apps/web/emails` (December 2026). This is a record: the plans, the trial and Flik-Speed have since been dropped.

**Claims that aren't true or can't be checked (fix first):**

- Hard-coded hero stats: $50M+ paid, 100K+ creators, 2M+ products sold, 99.9% uptime (`components/storefront/hero.tsx`).
- "Join 100,000+ creators" (`final-cta.tsx`), which also contradicts "Join thousands of creators" (`testimonials.tsx`).
- "Trusted by creators at OpenAI, Linear, Figma, Vercel, Notion, Stripe" (`hero.tsx`).
- Three invented 5-star testimonials, one of which names Gumroad (`testimonials.tsx`).
- "AI-Powered Insights", "SSO & SAML", "24/7 Dedicated" support, "195+ countries": confirm each is real or remove it.
- A visible "Demo Video Placeholder" (`how-it-works/page.tsx`).
- Footer Company, Resources and Legal links all point to `#`.
- Demo data in the dashboard: store name "Andy Commerce", a 555 phone number, fake invoices and a test card.

**Facts that contradict each other:**

- **Fees:**
  - The pricing page says 7% / 5% / 3%.
  - The final CTA says "5% transaction fee only" next to "Free forever starter plan".
  - An unused `storefront/pricing.tsx` says 9% / $19 / $49.
  - The admin pages say 10%.
  - The backend defines no fee at all.
- **Payouts:**
  - "Instant" (hero, final CTA, how it works).
  - "Within 24 hours" (features).
  - "In minutes, not days" (comparison table).
  - "24 hours instant, 3–5 business days standard" (FAQ).
  - Settings offer a daily, weekly or monthly schedule with a $100 minimum.
- **Monthly fees:** "No monthly fees" sits on pages that sell $29 and $79 monthly plans.
- **Product scope:** marketing covers digital products, memberships and services. Onboarding also offers "Physical products", and the help centre covers shipping, inventory and returns.

**Style drift:**

- Headings are about 60% sentence case and 40% Title Case. The same item is written both ways ("Custom Domain Support" and "Custom domain support").
- About 12 exclamation marks in product UI and email.
- About 20 "Failed to…" errors with no next step.
- Six different labels for the same sign-up link.
- Three names for the role (creator, seller, merchant) and four for the place (store, storefront, seller workspace, buyer workspace).
- "Flik-Speed" is written three ways, one with ™.
- Buzzwords: powerful, premium, beautiful, scale, limitless, "everything you need" (three times), "peace of mind", "journey".

## Facts the copy uses

Decided in December 2026. Every page says these the same way.

| Fact              | Copy                                                                                                                                                                    |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Plans             | None. No monthly fee and no trial. Every store gets every feature.                                                                                                      |
| Fee               | 10% + $0.50 per paid sale. 9% + $0.50 once the store has sold $1,000 in the last 30 days, 8% + $0.50 at $5,000. Card processing is included. Free products have no fee. |
| Payouts           | 3 to 5 business days, for everyone.                                                                                                                                     |
| What you can sell | Digital first, physical too: downloads, courses, memberships, plus prints and merch you ship yourself.                                                                  |
| Proof             | None yet. Flik is a showcase project, so there are no stats, logos or testimonials. The landing page shows "Who it's for" instead.                                      |
| Demo              | The footer says "Flik is a demo project. Payments are simulated." Checkout shows a warning not to enter real card details.                                              |

Features that are described but not built, and claims we removed, are tracked in [the feature backlog](../specs/feature-backlog.md) with the copy to restore.
