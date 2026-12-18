# Card

The surface for grouped content: `src/components/ui/card.tsx` with `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter`, plus `CardNested`, `CardList` and `CardListItem`.

**Consumer provides:** the content. `CardTitle` is a 14px/500 label in `muted-foreground` (not a heading); put the big number or the content's own heading inside `CardContent`.

**Spec:** `radius-xl` (12px), 1px `border`, 20px padding, `surface-1` ground. Stat cards set the number in the `metric` style with tabular figures.

**Do:** lay cards in a grid with 16px gaps in the dashboard, 24px on marketing pages.
**Don't:** nest a Card in a Card (use `CardNested`); don't add coloured left borders.
