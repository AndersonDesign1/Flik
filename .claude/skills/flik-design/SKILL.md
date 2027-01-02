---
name: flik-design
description: Flik's design rules for the dashboard, storefront and marketing site. Use when building, restyling or reviewing any Flik UI in apps/web, writing its copy, adding a component, a chart or an animation, or touching store themes.
---

# Flik design

Apply these rules when you build, restyle or review Flik screens. Each rule has a short ID so reviews can cite it ("breaks `no-pill-dots`"). The living reference is the `/design` page (`apps/web/src/app/design`); the full v4 rules are in `docs/design-system`.

Before you finish, run from `apps/web`: `bun x tsc --noEmit -p .`, `bun test`, `bun run lint:ui` and `bun x biome check` on the files you changed.

## Demo

### `demo-is-data` The demo is real data in its own realm

Screens never switch to mock data or fixtures for the demo. The `/demo` account sees demo rows through the same queries as everyone else (AGENTS.md, "Live and demo data"). Where the server refuses something in the demo, like uploads, disable the control with `useIsDemo()` and say why in a short note next to it. `DemoBanner` in the dashboard shell already tells people they're in the demo, so don't add more banners.

## Logo

The mark is two cards, the front one flicked forward. Use the components in
`src/components/brand`, never a letter in a box.

- `FlikLogo` (mark and word) in headers and sign-in; `FlikMark` alone when
  space is tight, with `label="Flik"` when nothing else names it.
- Tones: `brand` on light or dark grounds, `on-brand` on the fixed `bg-logo-tile` violet,
  `on-ink` on a fixed ink tile, `mono` for one-colour use.
- Clear space is 0.375 of the mark on every side. Smallest: mark 16px,
  logo 88px wide. At 24px and under the small cut is picked for you.
- Never stretch, turn, recolour, outline or shadow it, or close the gap.
- `FlikLoader` is the mark as a loader; it holds still under Reduce Motion.
- Files for outside the app are in `public/brand`. Emails use
  `flik-logo-email.png`, since many mail apps drop SVG.

## Tokens

### `semantic-tokens` Use semantic tokens, never hex or palette classes

Colour comes from the tokens in `globals.css`: `bg-background`, `text-muted-foreground`, `bg-success-subtle text-success`. Hex values and Tailwind palette classes skip dark mode and drift from the system.

**Do**

```tsx
<p className="text-muted-foreground">Updated 2 min ago</p>;
```

**Don't**

```tsx
<p className="text-gray-500">Updated 2 min ago</p>
<p style={{ color: "#83837d" }}>Updated 2 min ago</p>
```

### `theme-system-first` System, Light, Dark, in that order

Where people can pick a theme, use `ThemeSwitch` with `useColorScheme(key)`. System is first and is the default for anyone who hasn't picked: it follows the device and changes with it live. A pick of Light or Dark is kept in localStorage under the key. Put the `dark` class on `<html>` so menus and dialogs in portals follow.

**Do**

```tsx
const { resolved, scheme, setScheme } = useColorScheme("flik-design-theme");
useLayoutEffect(() => {
  document.documentElement.classList.toggle("dark", resolved === "dark");
}, [resolved]);
<ThemeSwitch onChange={setScheme} value={scheme} />;
```

**Don't**

```tsx
<Button onClick={() => setDark((on) => !on)}>Dark theme</Button>;
```

### `no-dark-overrides` Let the token handle dark mode

Every token has its own dark value, so a `dark:` colour override is almost always wrong. Add or fix a token instead.

**Do**

```tsx
<div className="bg-card border-border border" />;
```

**Don't**

```tsx
<div className="border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900" />;
```

### `type-scale` Use the named type steps

Sizes come from the v4 scale: `text-display-xl`, `text-title-1`, `text-body-sm`, `text-caption`, `text-metric`, `text-overline`, `text-data`, `text-code`. Each step carries its line height, tracking and weight. Arbitrary sizes fail `no-raw-values`.

**Do**

```tsx
<h2 className="text-title-1 text-balance">Overview</h2>;
```

**Don't**

```tsx
<h2 className="text-[26px] leading-tight font-semibold">Overview</h2>;
```

### `display-font-scope` Bricolage for headlines, and three jobs in the dashboard

`font-display` is for marketing and storefront headlines. In the dashboard it’s only for the page title, the one number a page is about, and a sale coming in. The cart and checkout use Geist.

**Do**

```tsx
<h1 className="font-display text-display-xl text-balance">Ada’s presets</h1>;
```

**Don't**

```tsx
// In the dashboard: a card's heading isn't the page's title
<h3 className="font-display text-title-3">Payout history</h3>;
```

### `tabular-money` Money and counts use tabular figures

Every amount, count and percent gets `tabular-nums` so digits don’t jump. Money always has a currency sign and two decimals in the product.

**Do**

```tsx
<span className="text-metric tabular-nums">$12,480.00</span>;
```

**Don't**

```tsx
<span className="text-2xl">12480</span>;
```

## Colour

### `ink-primary` Ink is the action colour

The default Button is near-black ink (`primary`) and marks the one main action in a region. Everything else is `outline`, `secondary` or `ghost`.

**Do**

```tsx
<Button>New product</Button>
<Button variant="outline">Preview store</Button>
```

**Don't**

```tsx
<Button variant="brand">New product</Button>
<Button variant="brand">Preview store</Button>
```

### `brand-violet` Violet marks the brand and the money

`brand` is for Buy and Pay buttons, links (`text-link`), focus rings, switches, meters and the highlighted chart series. `brand-soft` is the tint behind "New" and selected items. Don't use violet to decorate.

**Do**

```tsx
<Button variant="brand">Pay $23.20</Button>
<Badge variant="brand">New</Badge>
```

**Don't**

```tsx
<h3 className="text-brand">Recent orders</h3>;
```

### `status-pairs` Status colours come in pairs, with a word

`success`, `warning`, `danger` and `info` always sit on their `-subtle` ground and say the state in words. Colour alone never carries meaning.

**Do**

```tsx
<Badge variant="success">Paid</Badge>;
```

**Don't**

```tsx
<span className="bg-success size-2 rounded-full" />;
```

### `no-pill-dots` No dots in pills

Badges, chips and pills are text only. Colour says the state; a status dot inside a pill reads as generated UI and is never used in Flik.

**Do**

```tsx
<Badge variant="warning">Pending payout</Badge>;
```

**Don't**

```tsx
<Badge variant="warning">
  <span className="bg-warning size-1.5 rounded-full" />
  Pending payout
</Badge>;
```

### `no-decorative-lines` Lines must separate something

A divider, border or rule earns its place by separating two things or framing a control. Decorative lines, underlines and accent bars are out.

**Do**

```tsx
<Separator />  {/* between the subtotal and the fees */}
```

**Don't**

```tsx
<div className="bg-brand mx-auto h-1 w-12 rounded-full" />  {/* under a heading */}
```

## Copy

### `copy-two-sentences` Two sentences at most

Each block of copy is one or two short sentences. Cut the second if the first does the job.

**Do**

```tsx
<p>Your payout lands in 3 to 5 business days.</p>;
```

**Don't**

```tsx
<p>
  We know how important cash flow is. That’s why we built
  simple payouts. Your payout lands in 3 to 5 business days, every time.
</p>;
```

### `copy-no-company-names` Name no other companies

Copy never compares Flik with a named company or uses their logos, quotes or stats. Say what Flik does, with the real number.

**Do**

```tsx
<p>10% + $0.50 per sale. No monthly fee.</p>;
```

**Don't**

```tsx
<p>Cheaper than [another platform] and faster than [another one].</p>;
```

### `button-verb-object` Buttons say what they do

A button is a verb and an object in sentence case. The confirming button in a dialog repeats the title’s verb.

**Do**

```tsx
<Button>Delete product</Button>;
```

**Don't**

```tsx
<Button>Submit</Button>
<Button>OK</Button>
```

### `smart-punctuation` Real quotes and apostrophes

Copy uses ’ “ ” and …, never straight quotes or three dots. No exclamation marks and no emoji in the product.

**Do**

```tsx
<p>We couldn’t save your product. Check your connection and try again.</p>;
```

**Don't**

```tsx
<p>Oops! We couldn't save your product...</p>;
```

## Components

### `catalog-first` Reuse what the catalog has

Check the component index below (and `/design`) before building anything. A new component goes in `src/components/ui`, gets an entry in `src/lib/design-catalog.ts` and a demo in `src/app/design/component-demos.tsx`, and `bun run design:index` regenerates the index here.

**Do**

```tsx
import { Badge } from "@/components/ui/badge";
```

**Don't**

```tsx
function StatusPill() {
  return <span className="rounded-full px-2 …" />;
}
```

### `use-primitives` No raw controls

Use `Button`, `Input`, `Label` and friends instead of raw `<button>`, `<input>` or `<label>`. Base UI is only imported inside `src/components/ui`.

**Do**

```tsx
<Button onClick={save}>Save draft</Button>;
```

**Don't**

```tsx
<button className="rounded-lg bg-black px-4 text-white" onClick={save}>
  Save draft
</button>;
```

### `shared-states` Errors, busy and progress use the shared parts

A field's hint and error go through `Field` (or `FieldError`), an error box in the page is a `Callout`, a busy control gets `Spinner`, and a share of a whole is a `Progress` bar. Don't draw them again by hand.

**Do**

```tsx
<Callout tone="danger">{error}</Callout>;
```

**Don't**

```tsx
<p className="bg-danger-subtle text-danger rounded-lg px-3 py-2" role="alert">
  {error}
</p>;
```

### `layout-only-classname` className places, variants style

`className` on a primitive only sets margin, size, position or layout. A different look is a variant on the primitive.

**Do**

```tsx
<Button className="w-full" variant="store">
  Buy now
</Button>;
```

**Don't**

```tsx
<Button className="bg-brand rounded-full text-white">Buy now</Button>;
```

## Motion

### `motion-transform-opacity` Animate transform and opacity only

Move things with `x`, `y`, `scale`, `rotate` and `opacity`. Never animate height, width, top or margin; to open a block, use a one-cell grid or let the content fade in place.

**Do**

```tsx
<motion.div animate={{ opacity: 1, y: 0 }} initial={{ opacity: 0, y: 8 }} />;
```

**Don't**

```tsx
<motion.div animate={{ height: "auto" }} initial={{ height: 0 }} />;
```

### `motion-durations` Use the motion tokens

Timings come from `src/lib/design-system.ts`: `DURATION.fast` (150ms) for hovers and exits, `DURATION.normal` (200ms) for menus and toggles, `DURATION.slow` (300ms) for dialogs and toasts, with `EASING.outQuart`. Exits are faster than entrances and use `EASING.in`.

**Do**

```tsx
transition={{ duration: DURATION.normal, ease: EASING.outQuart }}
```

**Don't**

```tsx
transition={{ duration: 1.2, type: "spring", bounce: 0.6 }}
```

### `motion-reduced` Respect reduced motion in the component that animates

Read `useReducedMotion()` in the component that animates. With it on, nothing travels, scales or rolls; opacity fades stay at `DURATION.fast`. Outtrue’s `reduced-motion-guard` checks this.

**Do**

```tsx
const reduce = useReducedMotion();
<motion.li
  animate={{ opacity: 1, y: 0 }}
  initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
/>;
```

**Don't**

```tsx
<motion.li animate={{ y: 0 }} initial={{ y: 40 }} />;
```

## Pacing

The approved way Flik's marketing pages move, and a standing rule for every new one: calm and bold. The type and objects stay big; the calm comes from the pace. The numbers and the reasons are in `docs/design-system/pacing.md`; try it on `/design`.

### `pace-one-push` One push, one moment

One push of the wheel, trackpad, a key or a finger moves the page to the next stop, however hard it is, and the page holds there until the next push. Give the page `<Screens />`, mark each section with `data-screen`, and put `<Stops steps={n} />` in every pinned scene. Never write a second scroll handler.

**Do**

```tsx
<Screens />
<section className={cn(screen.screen, "bg-tint-blue")} data-screen>…</section>
```

**Don't**

```tsx
<motion.div
  style={{ x: useTransform(scrollYProgress, [0, 1], ["0%", "-400%"]) }}
/>;
```

### `pace-scene-speed` A scene has a top speed

`useSteps` plays a pinned scene with the scroll, but never faster than its `pace`: 0.4 to 0.8 steps a second, slower when there is more to read. A begun move finishes by itself, and nothing runs on a clock or waits for a click.

**Do**

```tsx
useSteps(track, 3, draw, 0.6);
```

**Don't**

```tsx
useEffect(() => {
  const id = setInterval(next, 3000);
  return () => clearInterval(id);
}, []);
```

### `pace-one-lead` One thing leads at a time

The main thing moves, stops, and only then does the caption fade in. The old caption is gone before the new one comes. Captions only fade, nothing crosses in front of the product, and side objects leave by the side they came from.

**Do**

```ts
caption.style.opacity = String(ease(at, 0.75, 1)); // the machine stopped at 0.7
```

**Don't**

```ts
caption.style.transform = `translateX(${at * 100}%)`; // flies in while the machine runs
```

### `pace-full-screen` Every section is one whole screen

A section fills the window (`min-height: max(100svh, 34rem)`), keeps clear of the navbar (`--nav`), and is sized in `svh` so nothing important is cut off. Only a section with more to read than fits may be taller, and there the page scrolls freely.

### `pace-small-extras` Decoration moves a little

Objects lean 14° at most and drift 10% at most with `useDrift`. The section must be complete and readable at any point of it.

### `pace-way-out` The reader can always leave

The scrollbar, links, Home, End, Tab and find in page take over at once. Reduced motion gets plain scrolling and whole steps, and without scripts every scene is one finished screen.

## Charts

### `charts-kit` Build charts with Flik’s chart kit

Use `TrendArea`, `RevenueBars`, `KpiSparkline` and `PayoutRing` from `src/components/charts`, inside `ChartFrame` for loading, empty and error states. One series is `chart-1`, the rest `chart-bar`; the answer sits above the chart in words. Don’t add new Recharts charts.

**Do**

```tsx
<ChartFrame height={180 + SUMMARY_SPACE} onRetry={refetch} state={state}>
  <TrendArea data={data} label="Sales, last 30 days" />
</ChartFrame>;
```

**Don't**

```tsx
<LineChart data={data}>
  <Line stroke="#8b5cf6" />
</LineChart>;
```

## Icons

### `icons-phosphor` Phosphor only, from the SSR entry

Import from `@phosphor-icons/react/ssr` with an alias. Icons take `currentColor`, and an icon-only button has an `aria-label`.

**Do**

```tsx
import { PlusIcon as Plus } from "@phosphor-icons/react/ssr";
<Button aria-label="Add product" size="icon" variant="outline">
  <Plus />
</Button>;
```

**Don't**

```tsx
import { Plus } from "lucide-react";
<Button size="icon">
  <Plus />
</Button>;
```

### `icon-weights` One weight per job

`regular` at 16px in the product, `fill` only for the active sidebar item, `duotone` for icon tiles and empty states, `light` at 32px and up on marketing pages, `bold` only for the copied tick.

**Do**

```tsx
<House weight={active ? "fill" : "regular"} />;
```

**Don't**

```tsx
<House weight="bold" />;
```

### `animated-icon` Icons move with their control

Use `AnimatedIcon` with one of seven movements (turn, nudge, lift, drop, ring, spin, flip), or `CopySwapIcon` for copy. The whole control triggers it, once, and it stays still with reduced motion on.

**Do**

```tsx
<Button>
  <AnimatedIcon icon={Plus} movement="turn" />
  New product
</Button>;
```

**Don't**

```tsx
<Plus className="animate-bounce" />;
```

## Store themes

### `store-tokens-scope` Store tokens only inside `[data-store-theme]`

A creator’s theme lives in `--store-*` variables that `StoreThemeProvider` sets on one wrapper. Use the store utilities (`bg-store-bg`, `text-store-fg`, `text-store-link`, `rounded-store`, `font-store-display`, `Button variant="store"`, `Badge variant="store"`) only inside it, and Flik’s app tokens everywhere else.

**Do**

```tsx
<StoreThemeProvider scope={slug} theme={store.theme}>
  <Button variant="store">Buy now</Button>
</StoreThemeProvider>;
```

**Don't**

```tsx
// In the dashboard, outside any store
<Button variant="store">Save settings</Button>;
```

### `store-never-app-tokens` A store never changes Flik’s tokens

`resolveStoreTheme` only writes `--store-*` names. Don’t set `--primary`, `--brand` or any app token from a store’s settings, and don’t restyle the dashboard from a theme.

**Do**

```ts
const { vars } = resolveStoreTheme(theme); // only --store-* keys
```

**Don't**

```tsx
<div style={{ "--brand": store.accent }}>…</div>;
```

### `store-contrast` Let the theme function fix contrast

Pass the creator’s colour through `resolveStoreTheme`, which keeps it when text on it reaches 4.5:1 and otherwise moves its lightness (hue kept) until it does. Show `describeAdjustments` to the creator when it changed their colour.

**Do**

```ts
const { vars, adjustments } = resolveStoreTheme({ accent: pickedHex });
```

**Don't**

```tsx
<button style={{ background: pickedHex, color: "#fff" }}>Buy now</button>;
```

### `store-layout-first` A new look changes the layout

Two stores in other colours still look alike. A theme has a `layout` (`shelf`, `magazine`, `tabletop`, `index`) next to its colour, type and corners, and `StoreLayout` draws it. Show looks with different layouts, never one page recoloured, and make a new layout place its products in a way the others don’t.

**Do**

```tsx
<StoreThemeProvider scope={slug} theme={theme}>
  <StoreLayout layout={theme.layout} {...store} />
</StoreThemeProvider>
```

**Don't**

```tsx
// The same grid three times, in three colours
{accents.map((accent) => <Shelf accent={accent} key={accent} />)}
```

### Where saved themes and custom domains plug in

Flik is multi-tenant: one app serves every store, picked by its custom domain or its subdomain. These are the agreed plans; none is built yet.

- **Saved theme.** One theme record per store in Convex, with a draft and a published version, so a creator can try changes without touching the live store. The store page (and the product page) reads the published one and passes it to `StoreThemeProvider` as `theme`. `normalizeStoreTheme` already fills in missing or unknown values.
- **Fonts.** Flik’s own fonts stay as they are. Stores pick from a preloaded set of popular fonts or upload their own font files, checked for type and size and stored with other media. Only the fonts a store uses load.
- **Custom domains.** The creator types a domain, Flik shows the DNS record to add, then verifies it and issues the certificate on its own through Cloudflare for SaaS custom hostnames, since Flik runs on Cloudflare. Show the pending state until it verifies.
- **Routing.** Each request looks up the store by custom domain first, then by subdomain, then renders the same store page and provider. For a server-rendered `<style>` on that domain, `storeThemeCss(theme, slug)` returns the scoped rule.
- **No paid tiers.** Every store gets themes and custom domains.

## Component index

Generated from `apps/web/src/lib/design-catalog.ts`; `design-catalog.test.ts` fails when they differ. **stable**: reuse as it is. **new**: settle it with its first real use. **review**: fix the noted issue before more reuse.

<!-- catalog:start -->
| Component | Group | Status | Source | Use |
| --- | --- | --- | --- | --- |
| Button | Actions | stable | `apps/web/src/components/ui/button.tsx` | Ink `default` for the one main action, `brand` for Buy and Pay, `outline` and `ghost` for the rest. `store` variants follow a store theme. |
| DropdownMenu | Actions | stable | `apps/web/src/components/ui/dropdown-menu.tsx` | Row actions and account menus. Opens from its trigger; items are verbs. |
| Pagination | Actions | stable | `apps/web/src/components/ui/pagination.tsx` | Page links under long lists. The current page is outlined. |
| Badge | Status | stable | `apps/web/src/components/ui/badge.tsx` | A pill of words only. Colour says the state, the word says it again. Never a dot. |
| StatusBadge | Status | stable | `apps/web/src/components/shared/status-badge.tsx` | Order, product and customer states with fixed words and colours. |
| TrendChip | Status | stable | `apps/web/src/components/ui/trend-chip.tsx` | How a number moved, to one decimal, with the period it compares against. |
| EmptyState | Status | stable | `apps/web/src/components/ui/empty-state.tsx` | Stands in for an empty table or page: a tile, a plain title, one line and one action. |
| IconTile | Status | stable | `apps/web/src/components/ui/icon-tile.tsx` | A soft square of colour per product kind, so rows scan by kind. Never for state. |
| SegmentedControl | Actions | stable | `apps/web/src/components/ui/segmented-control.tsx` | A muted track with a card pill that slides to the chosen period. Five options at most. |
| ThemeSwitch | Actions | new | `apps/web/src/components/ui/theme-switch.tsx` | System, Light or Dark, with `useColorScheme`. System comes first and is the default: it follows the device live. A pick of Light or Dark is kept. |
| Kbd | Actions | new | `apps/web/src/components/ui/kbd.tsx` | A key or shortcut on a quiet key cap, like ⌘K on the search button. |
| Skeleton | Status | review | `apps/web/src/components/ui/skeleton.tsx` | The final layout with the data removed. Still pulses; v4 asks for a slow sheen. |
| Spinner | Status | new | `apps/web/src/components/ui/spinner.tsx` | Work in progress inside a control, as a button saves. Say what is happening in words beside it; use Skeleton for content that is still loading. |
| Callout | Status | new | `apps/web/src/components/ui/callout.tsx` | A sentence or two in the flow of a page: a save that failed, numbers that may be old, the demo notice. `danger` is read out as an alert. |
| Progress | Status | new | `apps/web/src/components/ui/progress.tsx` | A thin bar for a share of a whole. `brand` for steps toward a goal, `chart` for a share beside a chart. |
| Toaster | Status | stable | `apps/web/src/components/ui/sonner.tsx` | Sonner toasts on the popover ground. One message per event; undo beats confirm. |
| Tooltip | Status | stable | `apps/web/src/components/ui/tooltip.tsx` | Names an icon button. The first waits 500ms; neighbours open at once. |
| Input | Forms | stable | `apps/web/src/components/ui/input.tsx` | Text, email and price fields. Errors show after you leave the field. |
| PasswordInput | Forms | stable | `apps/web/src/components/ui/password-input.tsx` | A password field with a show and hide button. |
| Textarea | Forms | stable | `apps/web/src/components/ui/textarea.tsx` | Grows with its content. For descriptions and notes. |
| Label | Forms | stable | `apps/web/src/components/ui/label.tsx` | Names a field. Every field has one, visible or not. |
| Field | Forms | new | `apps/web/src/components/ui/field.tsx` | A label, its control, a hint and an error. The error says how to fix it and the hint stays. Use `fieldDescribedBy` to tie both to the control. |
| Select | Forms | stable | `apps/web/src/components/ui/select.tsx` | One choice from a short list. Shows the label, not the value. |
| Slider | Forms | stable | `apps/web/src/components/ui/slider.tsx` | A number by feel, with its value written above. For trying things out, not for exact amounts. |
| Checkbox | Forms | stable | `apps/web/src/components/ui/checkbox.tsx` | Checked, unchecked and partly checked. Brand violet when on. |
| InputOTP | Forms | stable | `apps/web/src/components/ui/input-otp.tsx` | One real input under six slots, so paste and autofill work. |
| Card | Containers | stable | `apps/web/src/components/ui/card.tsx` | A hairline frame with no shadow. Frames charts, tables and settings. |
| Accordion | Containers | stable | `apps/web/src/components/ui/accordion.tsx` | Questions and answers. The caret flips; the panel never bounces. |
| Separator | Containers | stable | `apps/web/src/components/ui/separator.tsx` | Only between two things. Never as decoration. |
| ScrollArea | Containers | stable | `apps/web/src/components/ui/scroll-area.tsx` | A scrolling region with a quiet bar, for menus and panels. |
| Avatar | Containers | stable | `apps/web/src/components/ui/avatar.tsx` | A photo with initials as the fallback. |
| Dialog | Overlays | stable | `apps/web/src/components/ui/dialog.tsx` | A focused task over the page. Its title names it; its button repeats the verb. |
| AlertDialog | Overlays | stable | `apps/web/src/components/ui/alert-dialog.tsx` | Only for what can’t be undone. Says what is lost and how much. |
| Sheet | Overlays | stable | `apps/web/src/components/ui/sheet.tsx` | A side panel for details and the mobile menu. |
| Table | Data | stable | `apps/web/src/components/ui/table.tsx` | Mono column heads, right-aligned tabular money, quiet row hover. |
| MetricCard | Dashboard | review | `apps/web/src/components/shared/metric-card.tsx` | One KPI with its change. Still on older violet names; move to v4 tokens. |
| TimeframeSelector | Dashboard | stable | `apps/web/src/components/shared/timeframe-selector.tsx` | The segmented range control above charts. |
| Sidebar | Dashboard | stable | `apps/web/src/components/ui/sidebar.tsx` | The dashboard shell’s navigation on its violet frame. The active item is filled with the violet of the shelf. |
| SplitView | Dashboard | review | `apps/web/src/components/ui/split-view.tsx` | A list with a detail panel. Animates width today; move it to transforms. |
| AnimatedIcon | Motion | stable | `apps/web/src/components/ui/animated-icon.tsx` | Seven movements, played once when the whole control is hovered or focused. |
| BackgroundGrid | Motion | stable | `apps/web/src/components/ui/background-grid.tsx` | The dotted working surface behind builders, previews and empty states. |
| StoreThemeProvider | Store | new | `apps/web/src/components/storefront/store-theme-provider.tsx` | Scopes a creator’s colours, fonts and corners to their store. Flik’s tokens stay put. |
| ProductBox | Store | new | `apps/web/src/components/storefront/product-box.tsx` | A product as a box on a shelf, with its cover or its name on the front. It fills the width it’s given; write the name next to it too. |
| StoreLayout | Store | new | `apps/web/src/components/storefront/store-layout.tsx` | A store’s front page as Shelf, Magazine, Tabletop or Index. Use it inside StoreThemeProvider; it fits the width it’s given. |
<!-- catalog:end -->
