# Flik design system

The shared foundation for the storefront and the seller app. Read this before building or restyling any screen.

| File                                     | What                                                               |
| ---------------------------------------- | ------------------------------------------------------------------ |
| [README.md](./README.md)                 | Rules: voice, colour, type, space, motion, icons (this page)       |
| [voice.md](./voice.md)                   | Voice and content: words, casing, fees, proof, microcopy, rewrites |
| [pacing.md](./pacing.md)                 | How marketing pages move: one push of the scroll, one moment       |
| [recommendation.md](./recommendation.md) | Why the system came first and the order of work                    |
| [audit.md](./audit.md)                   | What was broken, what is fixed, what is left to clean up           |
| [tokens.json](./tokens.json)             | Every token with light and dark values and a usage note            |
| [components/](./components)              | Guidelines for Button, Badge, Card, Input, Table                   |

**Where it lives in code**

- Tokens: `apps/web/src/app/globals.css` (`:root` for light, `.dark` for dark, mapped to Tailwind in `@theme inline`). `tokens.json` mirrors it: change both together.
- Fonts: `apps/web/src/app/layout.tsx` (`next/font/google`: Geist, Geist Mono, Bricolage Grotesque).
- Components: `apps/web/src/components/ui`.
- Live reference: run the app and open `/design` (both themes).
- Agent rules: [`.claude/skills/flik-design/SKILL.md`](../../.claude/skills/flik-design/SKILL.md) lists the rules with short IDs and the component index from `src/lib/design-catalog.ts`.
- Guardrail: `bun test` in `apps/web` runs `src/lib/design-tokens.test.ts`, which fails on any colour class whose colour isn't defined.
- Visual version: the "Flik design system" artifact on claude.ai mirrors these files.

**Using tokens in Tailwind:** every colour token is a utility: `bg-surface-1`, `text-muted-foreground`, `border-border-strong`, `bg-success-subtle text-success`, `font-display`. Prefer these over raw palette classes (`gray-500`, `emerald-600`) and hex values.

---

Flik is a storefront and checkout for people who sell digital products: templates, planners, icon packs, courses. Two surfaces share one system: the **storefront** (landing, pricing, store pages, product pages, checkout) where buyers arrive, and the **app** (seller dashboard, account, staff and super-admin) where sellers work. Build both from the tokens below and never from raw Tailwind palette classes.

## Voice and content

Flik sounds like a sharp friend who has sold online before: plain, quick, honest about money, and on the creator's side. The full guide, with word list, fee rules, microcopy patterns and rewrites, is [voice.md](./voice.md).

- Talk to the creator as **you**. Flik is "we" only when it does the work.
- **Sentence case** everywhere. No exclamation marks in the product, and no emoji.
- Say the number: fees, payout times and limits are exact and the same on every page.
- Only claim what is true today. No invented stats, logos or testimonials.
- Buttons are a verb plus an object: "Create product", "Start selling". Never "Submit".
- The tagline is **Sell your digital products in a Flik.** Use "in a Flik" at most once per page.

## Colour

- `primary` is ink (gray-900, gray-50 in dark) for the main action. `brand` (Flik violet) is for links (`link`), checkboxes, meters, the focus `ring`, logo marks and the Buy and Pay buttons (the `brand` button). `brand-soft` is the violet tint behind "New" and the featured plan.
- Magenta and teal are retired. Their old class names now point at violet and `success`; use the v4 names in new code. Charts use `chart-bar` gray with one `chart-1` highlight and `chart-2` for comparisons.
- Neutrals are **warm**: `background`, `card`, `muted` (`color-neutral-cream`) and ink `foreground` (`color-neutral-charcoal`). Don't mix the cool `color-gray-*` scale onto these surfaces; reach for `muted-foreground` instead of a gray class.
- Status always uses the status pairs: `success`, `warning`, `danger`, `info` text on `success-subtle`, `warning-subtle`, `danger-subtle`, `info-subtle` (classes like `text-success bg-success-subtle`), and always with a word or icon. In code, use the `Badge` variants `success`, `warning`, `destructive`, `info`.
- Charts use `chart-1` to `chart-5` in order. Don't put `chart-1` and `chart-5` next to each other.
- Dark mode is a full theme, not an inversion: every colour above has a dark value. Test both.

## Type

- **Geist** (`sans`) is the interface face for everything in the app: `heading-1` to `heading-4`, `body`, `body-sm`, `label`, `caption`, `metric`.
- **Bricolage Grotesque** (`display`, class `font-display`) for storefront and marketing page titles: `display-xl` for the landing hero, `display-lg` and `display-md` for page and section openers. In the dashboard it has three jobs: the page title, the one number a page is about, and a sale coming in. Everything else there, and all of the cart and checkout, is Geist.
- **Geist Mono** (`mono`, style `code`) for slugs, order IDs, license and API keys.
- The dashboard's default text is `body-sm` (14px). Marketing body is `body-lg` (18px). Nothing goes below `caption` (12px).
- Numbers in tables and stat cards use tabular figures.
- Use the named styles, not arbitrary sizes: the code has 26 `text-[Npx]` values to fold into this scale.

## Space, shape and depth

- Spacing follows `space-xs` (4) to `space-3xl` (64). Dashboard: 16px gaps, 24px between cards, 32px between sections. Marketing: 64–128px between sections.
- Radii: `radius` (8px) for controls, `radius-xl` (12px) for cards and tables, `radius-2xl` (16px) for dialogs and image frames, `radius-full` for badges and avatars.
- Depth is quiet: `shadow-sm` on controls, `shadow-md` on menus, `shadow-lg` on dialogs. Cards use a 1px `border`, not a shadow; hover may lift to `shadow-lg`.
- Edges: `border` for decorative hairlines, `border-strong` for anything a person must find (inputs, checkboxes, outline buttons).

## The dashboard

- The frame is violet (`sidebar`), and the open item is the violet of the shelf. Pages sit on a white panel inside it.
- Every page opens with a band of colour, one per area, set by route in its layout (`Ground` in `page-ground.ts`). Text on it is `ground-foreground`, and a page's own filter goes beside the title with `BandAside`.
- Colour stays in the band. Below it, tables, charts and forms are plain white, so the numbers do the talking.
- Products are always `ProductBox`es standing on something: the violet shelf on Overview, light violet shelves on Products, small ones in lists.
- People in a store are `Pawn`s on the `ShopFloor`. Each figure is one real visitor, never decoration.
- A sale rings once (`SaleMoment`): the first ever fills the page, later ones take a corner. Both leave by themselves, and wait while someone reaches for them.

## Interaction and motion

- Focus: a 2px solid `ring` with a 2px offset in `background`, on every interactive element. It is 7:1 on every surface in both themes. `shadow-focus` may sit behind it as a soft halo, never alone.
- Hover tints use `accent` (a light gray). Pressed buttons scale to 0.98 on `easing-spring`.
- Transitions: `duration-normal` (200ms) with `easing-default` for most UI; `duration-slow` with `easing-smooth` for sheets and dialogs; `duration-slower` only on marketing reveals.
- Marketing pages follow [pacing.md](./pacing.md): one push of the scroll is one moment, and scenes have a top speed.
- With `prefers-reduced-motion`, drop scale and slide; keep opacity fades at `duration-fast`.
- Disabled is 50% opacity and no pointer events; show a spinner or "…" label while saving.

## Layout

- App: sidebar (`sidebar` tokens) + content max 1280px, 24px page padding (16px on mobile).
- Storefront: content max 1200px; hero and sections alternate `background` and `color-neutral-cream` bands.
- Product imagery sits in `radius-2xl` frames on `muted`; never stretch or crop text-bearing product shots.

## Iconography

- **Lucide** (`lucide-react`), 16px in buttons and table rows, 20px in nav, 1.5–2px stroke, `currentColor`. Don't mix icon sets.
- No logo file is in the repository (only `favicon.ico`). Until there is one, set **Flik** in `display` at weight 700 in `foreground`.

## Components

Five components are documented here with live previews: Button, Badge, Card, Input, Table. The full set in `src/components/ui` is 26 shadcn-based components ("new-york" style). Each preview matches the code; `/design` in the running app renders the real components in both themes.

Every colour class must point at a defined colour: `bun test` fails on one that does not (`src/lib/design-tokens.test.ts`).
