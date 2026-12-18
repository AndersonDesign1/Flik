# Audit and migration

Measured on `apps/web/src`. **Fixed** items landed with the v2 foundation; **Open** items are cleaned up screen by screen.

## Rendered wrong — fixed

| Where                                            | Problem                                                                              | Fix                                            |
| ------------------------------------------------ | ------------------------------------------------------------------------------------ | ---------------------------------------------- |
| `ui/button.tsx` `primary`, `destructive`, `link` | `accent-500/600`, `destructive-500` didn't exist: white text on nothing              | `bg-primary`, `bg-destructive`, `text-primary` |
| `ui/button.tsx` `default`                        | Black `gray-900`                                                                     | Violet `primary`                               |
| `bg-surface-1`, `bg-surface-2` (18 files)        | Not defined, so cards, inputs and panels were transparent                            | `surface-1`, `surface-2` tokens                |
| 10 files, `ui/badge.tsx` included                | `success-*`, `warning-*`, `destructive-*`, `accent-*` scales missing                 | Status tokens with `-subtle` grounds           |
| Dropdown, select and dialog items                | Highlighted in solid teal with white text (3.7:1)                                    | `primary-violet-50` tint, `foreground` text    |
| Product forms, Start selling, cart count         | `bg-gray-900 text-white`: in dark mode gray-900 is near-white, so the label vanished | `primary` button / tokens                      |
| Product page "Buy" button                        | White on teal (3.7:1)                                                                | `accent-strong` (5.5:1)                        |
| `.badge-*` utilities in `globals.css`            | Duplicate, unused badge styles                                                       | Removed                                        |
| `/design` page                                   | Said "Foundation for property-dey"                                                   | Rebuilt from the tokens, with a theme toggle   |

## Contrast (WCAG 2)

| Pair                                 | Was                   | Now                                                                                 |
| ------------------------------------ | --------------------- | ----------------------------------------------------------------------------------- |
| White on `secondary` magenta (light) | 3.5:1                 | Text fills use `secondary-strong` (6.0:1) — **open** where magenta fills carry text |
| White on `accent` teal (light)       | 3.7:1                 | `accent-strong` (5.5:1) — fixed on the product page and in menus                    |
| Error text on red tint               | 4.4:1                 | `danger` on `danger-subtle` (5.9:1) — fixed                                         |
| Input outline                        | 1.1:1                 | `border-strong` (3.3:1+) — fixed                                                    |
| Focus outline                        | 50% violet / 10% glow | Solid `ring` (7:1) — fixed                                                          |
| `chart-4` amber on white             | 2.2:1                 | `#d97706` (3.2:1) — fixed                                                           |

## Drift — open, clean as you go

| Pattern                                                | Count | Replace with                                               |
| ------------------------------------------------------ | ----- | ---------------------------------------------------------- |
| Raw palette classes (`gray-*`, `emerald-*`, `blue-*`…) | ~650  | `foreground`, `muted-foreground`, `border`, status tokens  |
| Direct brand-scale classes (`primary-violet-600`…)     | ~290  | `primary`, `ring`, `sidebar-accent`; keep scales for tints |
| Hex literals in `.tsx`                                 | 39    | Tokens                                                     |
| Arbitrary sizes `text-[Npx]`                           | 26    | The type styles                                            |
| Title Case headings ("Payment Details")                | many  | Sentence case                                              |

## Guardrail

`src/lib/design-tokens.test.ts` runs with `bun test` and fails on any colour class whose colour isn't defined in `globals.css`. On the old code it reports 92; now 0.
