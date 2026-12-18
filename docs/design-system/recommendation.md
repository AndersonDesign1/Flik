# Recommendation: what to do first

**Build the design system first, then the landing page and the dashboard as two separate tracks on top of it.**

## Why the system comes first

- Both surfaces share one `globals.css`, one Tailwind theme and the same 26 UI components. Redesigning one alone means fixing the same tokens twice, or the second one drifts from the first.
- The foundation had real bugs, not just style debt: 92 colour classes pointed at colours that didn't exist and rendered as nothing (see _Audit_). Fixing them once in tokens repaired both surfaces.
- With the system in place, anyone can work alone: every screen is built from named tokens and documented components.

## Keep the brand, sharpen it

| Keep                                          | Changed in v2                                                                 |
| --------------------------------------------- | ----------------------------------------------------------------------------- |
| Flik violet `#6d28d9` as the one brand colour | Default button is violet (it was `gray-900` black)                            |
| Warm cream and charcoal neutrals              | One status set: `success`, `warning`, `danger`, `info` with `-subtle` grounds |
| Geist for the whole app                       | **Bricolage Grotesque** (`font-display`) for storefront and marketing titles  |
| 4/8 spacing, 8px radius base                  | Visible control edges (`border-strong`) and a solid focus ring                |
| Light and dark themes                         | Text-safe fills: `secondary-strong`, `accent-strong`                          |

Bricolage Grotesque is free (OFL), variable, and has an optical-size axis: the 60px hero gets tight, expressive letterforms while 36px titles stay calm. Geist stays in the app because dense tables and numbers need a neutral, tabular face. Both load through `next/font/google` in `src/app/layout.tsx`.

## Order of work

1. **Foundation — done.** v2 tokens in `globals.css` and the Tailwind `@theme`; display font loaded; Button, Badge, Card, Input, menus and selects fixed; `/design` rebuilt; `bun test` guards against undefined colour classes.
2. **Landing page and marketing — separate track.** Hero, features, pricing, how-it-works, store and product pages. `display` type, cream bands, `secondary` and `accent` used sparingly.
3. **Dashboard — separate track.** Sidebar, stat cards, tables, forms, empty states. Only `sans`, `primary` and the status set; density over decoration.
4. **Clean the drift as you touch each screen** (see _Audit_), not in one big sweep.

Tracks 2 and 3 can run in either order or in parallel: they share nothing but tokens and components.
